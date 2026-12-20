package com.cephalosophie.kibotos;

import android.Manifest;
import android.graphics.Color;
import android.graphics.Rect;
import android.graphics.RectF;
import android.util.Size;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageAnalysis;
import androidx.camera.core.ImageProxy;
import androidx.camera.core.MeteringPoint;
import androidx.camera.core.Preview;
import androidx.camera.core.resolutionselector.AspectRatioStrategy;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.lifecycle.LifecycleOwner;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.tasks.Tasks;
import com.google.common.util.concurrent.ListenableFuture;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Le lecteur de cartes, côté Android (mobile/LECTEUR.md, section 17).
 *
 * La caméra (CameraX) s'affiche sous la page, rendue transparente : le viseur, ses couleurs
 * et ses boutons restent ceux du thème, en HTML. Le texte est lu sur le téléphone par
 * ML Kit (modèle livré dans l'APK : rien ne part sur le réseau pour lire une carte).
 *
 * Deux temps, pilotés par la page :
 *  - « veille » : cinq images par seconde au plus, réduites au tiers, pour savoir s'il y a
 *    une carte dans le cadre (des lignes de texte) ; événement « veille » ;
 *  - « rafale » : la mise au point se fait sur la carte, puis N images en pleine définition
 *    sont copiées en une seconde ; l'utilisateur peut alors bouger (« prise »). Elles sont lues
 *    de la plus nette à la moins nette (« lecture », une par image), jusqu'à ce que la page
 *    dise stop, puis « fin ».
 *
 * On ne lit que le cadre de la carte : une autre carte posée à côté ne compte pas.
 */
@CapacitorPlugin(name = "KbCamera", permissions = { @Permission(strings = { Manifest.permission.CAMERA }, alias = "camera") })
public class KbCameraPlugin extends Plugin {

    private static final String ARRET = "arret", VEILLE = "veille", RAFALE = "rafale";

    private PreviewView vue;
    private ProcessCameraProvider fournisseur;
    private Camera camera;
    private ExecutorService filImages, filLecture;
    private TextRecognizer moteur;

    private volatile String mode = ARRET;
    /** Le cadre de la carte, en fractions de la page : x, y, largeur, hauteur. */
    private volatile RectF cadre;
    private volatile int largeurVue, hauteurVue;
    /** La page dans l'aperçu (en pixels) : elle peut s'arrêter aux barres du système, l'aperçu non. */
    private volatile int pageX, pageY, pageL, pageH;
    private volatile boolean annulee;
    private long derniereVeille;

    // La rafale en cours.
    private final List<Prise> prises = new ArrayList<>();
    private int rafaleN;
    private long rafaleEcart, prochaine, rafaleDebut;
    private volatile long pretApres;
    /** Chaque rafale a son numéro : une lecture d'une rafale abandonnée ne se mêle pas à la suivante. */
    private volatile int rafaleId;

    private static final class Prise {
        byte[] nv21;
        int largeur, hauteur, rotation;
        double nettete;
        long t;
    }

    @Override
    public void load() {
        filImages = Executors.newSingleThreadExecutor();
        filLecture = Executors.newSingleThreadExecutor();
    }

    private TextRecognizer moteur() {
        if (moteur == null) moteur = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        return moteur;
    }

    /* ───────── Ouvrir, fermer ───────── */

    @PluginMethod
    public void ouvrir(PluginCall call) {
        lireCadre(call);
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "apresPermission");
            return;
        }
        demarrer(call);
    }

    @PermissionCallback
    private void apresPermission(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) demarrer(call);
        else call.reject("Kibôtos n’a pas accès à la caméra.", "NotAllowedError");
    }

    private void demarrer(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            WebView page = getBridge().getWebView();
            ViewGroup parent = (ViewGroup) page.getParent();
            page.addOnLayoutChangeListener(suiviPage);
            if (vue == null) {
                vue = new PreviewView(getContext());
                // Une TextureView : elle se compose sous la page transparente, ce que la SurfaceView ne garantit pas.
                vue.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
                vue.setScaleType(PreviewView.ScaleType.FILL_CENTER);
                vue.setBackgroundColor(Color.BLACK);
                vue.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
                    largeurVue = r - l;
                    hauteurVue = b - t;
                    placerPage();
                });
                parent.addView(vue, 0, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            }
            page.setBackgroundColor(Color.TRANSPARENT);
            ListenableFuture<ProcessCameraProvider> attente = ProcessCameraProvider.getInstance(getContext());
            attente.addListener(() -> {
                try {
                    fournisseur = attente.get();
                    lier(call);
                } catch (Exception e) {
                    call.reject("La caméra n’a pas pu démarrer : " + e.getMessage(), "NotReadableError");
                }
            }, ContextCompat.getMainExecutor(getContext()));
        });
    }

    private final android.view.View.OnLayoutChangeListener suiviPage = (v, l, t, r, b, ol, ot, or, ob) -> placerPage();

    private void placerPage() {
        WebView page = getBridge().getWebView();
        PreviewView v = vue;
        if (page == null || v == null) return;
        pageX = page.getLeft() - v.getLeft();
        pageY = page.getTop() - v.getTop();
        pageL = page.getWidth();
        pageH = page.getHeight();
    }

    /** Le cadre (fractions de la page) en pixels de l'aperçu : gauche, haut, droite, bas. */
    private float[] cadreDansVue(RectF c) {
        float pl = pageL > 0 ? pageL : largeurVue, ph = pageH > 0 ? pageH : hauteurVue;
        return new float[] { pageX + c.left * pl, pageY + c.top * ph, pageX + c.right * pl, pageY + c.bottom * ph };
    }

    private void lier(PluginCall call) {
        Preview apercu = new Preview.Builder()
            .setResolutionSelector(selecteur(new Size(1920, 1080)))
            .build();
        apercu.setSurfaceProvider(vue.getSurfaceProvider());
        // Le numéro de la carte n'a que 1,2 mm de haut : la lecture prend la meilleure définition
        // en 16:9 jusqu'à la 4K, le même cadrage que l'aperçu.
        ImageAnalysis analyse = new ImageAnalysis.Builder()
            .setResolutionSelector(selecteur(new Size(3840, 2160)))
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_YUV_420_888)
            .build();
        analyse.setAnalyzer(filImages, this::analyser);
        fournisseur.unbindAll();
        // La caméra arrière principale : celle qui fait la mise au point (la grand-angle du
        // téléphone de l'essai ne la fait pas, mobile/LECTEUR.md, section 16).
        camera = fournisseur.bindToLifecycle((LifecycleOwner) getActivity(), CameraSelector.DEFAULT_BACK_CAMERA, apercu, analyse);
        mode = VEILLE;
        JSObject r = new JSObject();
        r.put("lampe", camera.getCameraInfo().hasFlashUnit());
        Size taille = analyse.getResolutionInfo() != null ? analyse.getResolutionInfo().getResolution() : null;
        if (taille != null) {
            r.put("largeur", taille.getWidth());
            r.put("hauteur", taille.getHeight());
        }
        call.resolve(r);
    }

    private static ResolutionSelector selecteur(Size voulue) {
        return new ResolutionSelector.Builder()
            .setAspectRatioStrategy(AspectRatioStrategy.RATIO_16_9_FALLBACK_AUTO_STRATEGY)
            .setResolutionStrategy(new ResolutionStrategy(voulue, ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER))
            .build();
    }

    @PluginMethod
    public void fermer(PluginCall call) {
        arreterTout();
        call.resolve();
    }

    private void arreterTout() {
        mode = ARRET;
        annulee = true;
        getActivity().runOnUiThread(() -> {
            if (fournisseur != null) fournisseur.unbindAll();
            camera = null;
            getBridge().getWebView().removeOnLayoutChangeListener(suiviPage);
            if (vue != null) {
                ViewGroup parent = (ViewGroup) vue.getParent();
                if (parent != null) parent.removeView(vue);
                vue = null;
            }
            getBridge().getWebView().setBackgroundColor(Color.WHITE);
        });
    }

    @Override
    protected void handleOnDestroy() {
        arreterTout();
        if (moteur != null) moteur.close();
        filImages.shutdown();
        filLecture.shutdown();
    }

    /* ───────── Réglages ───────── */

    @PluginMethod
    public void regler(PluginCall call) {
        lireCadre(call);
        String m = call.getString("mode");
        if (VEILLE.equals(m) || ARRET.equals(m)) {
            annulee = true;
            mode = m;
        }
        call.resolve();
    }

    private void lireCadre(PluginCall call) {
        JSObject c = call.getObject("cadre");
        if (c == null) return;
        cadre = new RectF((float) c.optDouble("x", 0), (float) c.optDouble("y", 0),
            (float) (c.optDouble("x", 0) + c.optDouble("w", 1)), (float) (c.optDouble("y", 0) + c.optDouble("h", 1)));
    }

    @PluginMethod
    public void lampe(PluginCall call) {
        Camera cam = camera;
        if (cam == null || !cam.getCameraInfo().hasFlashUnit()) {
            call.reject("Pas de lampe");
            return;
        }
        boolean allumee = Boolean.TRUE.equals(call.getBoolean("allumee", false));
        getActivity().runOnUiThread(() -> {
            cam.getCameraControl().enableTorch(allumee);
            call.resolve();
        });
    }

    /**
     * La rafale : n images, une toutes les duree/n ms, après la mise au point sur la carte (au
     * plus 600 ms d'attente). Les lectures suivent, de la plus nette à la moins nette.
     */
    @PluginMethod
    public void rafale(PluginCall call) {
        lireCadre(call);
        int n = Math.max(1, Math.min(10, call.getInt("n", 6)));
        int duree = Math.max(200, Math.min(3000, call.getInt("duree", 900)));
        synchronized (prises) {
            prises.clear();
            rafaleN = n;
            rafaleEcart = duree / n;
            prochaine = 0;
            rafaleDebut = System.currentTimeMillis();
        }
        annulee = false;
        rafaleId++;
        pretApres = System.currentTimeMillis() + 600;
        mode = RAFALE;
        mettreAuPoint();
        JSObject r = new JSObject();
        r.put("rafale", rafaleId);
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        annulee = true;
        call.resolve();
    }

    private void mettreAuPoint() {
        Camera cam = camera;
        PreviewView v = vue;
        RectF c = cadre;
        if (cam == null || v == null || c == null) {
            pretApres = 0;
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                // Le bas de la carte, là où est la référence.
                float[] k = cadreDansVue(c);
                MeteringPoint point = v.getMeteringPointFactory().createPoint(
                    k[0] + (k[2] - k[0]) * 0.3f, k[1] + (k[3] - k[1]) * 0.85f, 0.25f);
                FocusMeteringAction action = new FocusMeteringAction.Builder(point, FocusMeteringAction.FLAG_AF | FocusMeteringAction.FLAG_AE)
                    .setAutoCancelDuration(4, TimeUnit.SECONDS).build();
                ListenableFuture<androidx.camera.core.FocusMeteringResult> f = cam.getCameraControl().startFocusAndMetering(action);
                f.addListener(() -> pretApres = 0, filImages);
            } catch (Exception e) {
                pretApres = 0;
            }
        });
    }

    /* ───────── Les images ───────── */

    private void analyser(ImageProxy image) {
        try {
            String m = mode;
            RectF c = cadre;
            if (ARRET.equals(m) || c == null || largeurVue == 0) return;
            int rot = image.getImageInfo().getRotationDegrees();
            Rect zone = zoneBrute(image.getWidth(), image.getHeight(), rot, c);
            if (zone.width() < 32 || zone.height() < 32) return;
            if (VEILLE.equals(m)) veiller(image, zone, rot);
            else if (RAFALE.equals(m)) prendre(image, zone, rot);
        } catch (Exception e) {
            JSObject d = new JSObject();
            d.put("erreur", String.valueOf(e.getMessage()));
            notifyListeners("erreur", d);
        } finally {
            image.close();
        }
    }

    /**
     * Le cadre de la carte (fractions de la page) dans l'image brute du capteur. L'aperçu
     * remplit sa vue comme object-fit: cover ; l'image d'analyse a le même cadrage, tournée.
     */
    private Rect zoneBrute(int w, int h, int rot, RectF c) {
        boolean debout = rot == 90 || rot == 270;
        float rw = debout ? h : w, rh = debout ? w : h;
        float vw = largeurVue, vh = hauteurVue;
        float s = Math.max(vw / rw, vh / rh);
        float ox = (vw - rw * s) / 2f, oy = (vh - rh * s) / 2f;
        // Un peu de marge : la carte n'est jamais posée au millimètre.
        float[] k = cadreDansVue(c);
        float mx = (k[2] - k[0]) * 0.06f, my = (k[3] - k[1]) * 0.04f;
        float u0 = (k[0] - mx - ox) / s, u1 = (k[2] + mx - ox) / s;
        float v0 = (k[1] - my - oy) / s, v1 = (k[3] + my - oy) / s;
        float x0, x1, y0, y1;
        switch (rot) {
            case 90: x0 = v0; x1 = v1; y0 = h - u1; y1 = h - u0; break;
            case 180: x0 = w - u1; x1 = w - u0; y0 = h - v1; y1 = h - v0; break;
            case 270: x0 = w - v1; x1 = w - v0; y0 = u0; y1 = u1; break;
            default: x0 = u0; x1 = u1; y0 = v0; y1 = v1;
        }
        int l = Math.max(0, (int) x0) & ~1, t = Math.max(0, (int) y0) & ~1;
        int r = Math.min(w, (int) x1) & ~1, b = Math.min(h, (int) y1) & ~1;
        return new Rect(l, t, Math.max(l, r), Math.max(t, b));
    }

    /** Une image réduite au tiers : y a-t-il une carte, et est-elle nette ? */
    private void veiller(ImageProxy image, Rect zone, int rot) throws Exception {
        long t0 = System.currentTimeMillis();
        // Cinq veilles par seconde au plus : la batterie, et la chaleur (section 16).
        if (t0 - derniereVeille < 200) return;
        derniereVeille = t0;
        int[] dim = new int[2];
        // Un pixel sur trois : la veille ne cherche que les grandes lignes de la carte (nom,
        // attaques) ; à un sur deux, ML Kit y passait 0,3 à 0,4 s sur le téléphone de l'essai.
        byte[] nv21 = nv21(image, zone, 3, dim);
        double net = nettete(nv21, dim[0], dim[1], rot);
        Text texte = Tasks.await(moteur().process(InputImage.fromByteArray(nv21, dim[0], dim[1], rot, InputImage.IMAGE_FORMAT_NV21)));
        if (!VEILLE.equals(mode)) return;
        JSObject d = lignes(texte, dim[0], dim[1], rot);
        d.put("nettete", Math.round(net));
        d.put("ms", System.currentTimeMillis() - t0);
        notifyListeners("veille", d);
    }

    /** La rafale : copier l'image, sans la lire ; la lecture vient après, sur un autre fil. */
    private void prendre(ImageProxy image, Rect zone, int rot) {
        long maintenant = System.currentTimeMillis();
        // La mise au point d'abord, sauf si elle traîne.
        if (pretApres > 0 && maintenant < pretApres) return;
        List<Prise> lot = null;
        synchronized (prises) {
            if (maintenant < prochaine || prises.size() >= rafaleN) return;
            Prise p = new Prise();
            int[] dim = new int[2];
            p.nv21 = nv21(image, zone, 1, dim);
            p.largeur = dim[0];
            p.hauteur = dim[1];
            p.rotation = rot;
            p.t = maintenant;
            p.nettete = nettete(p.nv21, p.largeur, p.hauteur, rot);
            prises.add(p);
            prochaine = maintenant + rafaleEcart;
            if (prises.size() >= rafaleN) {
                lot = new ArrayList<>(prises);
                prises.clear();
                mode = ARRET;
            }
        }
        if (lot != null) {
            JSObject d = new JSObject();
            d.put("n", lot.size());
            d.put("ms", maintenant - rafaleDebut);
            d.put("rafale", rafaleId);
            notifyListeners("prise", d);
            final List<Prise> aLire = lot;
            final int id = rafaleId;
            filLecture.execute(() -> lire(aLire, id));
        }
    }

    private void lire(List<Prise> lot, int id) {
        Collections.sort(lot, (a, b) -> Double.compare(b.nettete, a.nettete));
        int i = 0;
        for (Prise p : lot) {
            if (annulee || id != rafaleId) break;
            long t0 = System.currentTimeMillis();
            try {
                Text texte = Tasks.await(moteur().process(InputImage.fromByteArray(p.nv21, p.largeur, p.hauteur, p.rotation, InputImage.IMAGE_FORMAT_NV21)));
                if (annulee) break;
                JSObject d = lignes(texte, p.largeur, p.hauteur, p.rotation);
                d.put("index", i++);
                d.put("rafale", id);
                d.put("nettete", Math.round(p.nettete));
                d.put("ms", System.currentTimeMillis() - t0);
                d.put("largeur", (p.rotation == 90 || p.rotation == 270) ? p.hauteur : p.largeur);
                d.put("hauteur", (p.rotation == 90 || p.rotation == 270) ? p.largeur : p.hauteur);
                notifyListeners("lecture", d);
            } catch (Exception e) {
                JSObject d = new JSObject();
                d.put("erreur", String.valueOf(e.getMessage()));
                notifyListeners("erreur", d);
            }
        }
        JSObject d = new JSObject();
        d.put("annulee", annulee);
        d.put("rafale", id);
        notifyListeners("fin", d);
    }

    /** Les lignes lues, leur place en millièmes de l'image redressée (x, y, largeur, hauteur). */
    private static JSObject lignes(Text texte, int w, int h, int rot) {
        boolean debout = rot == 90 || rot == 270;
        float lw = debout ? h : w, lh = debout ? w : h;
        JSArray tab = new JSArray();
        for (Text.TextBlock bloc : texte.getTextBlocks()) {
            for (Text.Line ligne : bloc.getLines()) {
                Rect b = ligne.getBoundingBox();
                JSObject o = new JSObject();
                o.put("t", ligne.getText());
                o.put("c", Math.round(ligne.getConfidence() * 100) / 100.0);
                if (b != null) {
                    JSArray r = new JSArray();
                    // En millièmes, entiers : JSONArray.put(double) peut lever une exception.
                    r.put(Math.round(b.left / lw * 1000));
                    r.put(Math.round(b.top / lh * 1000));
                    r.put(Math.round(b.width() / lw * 1000));
                    r.put(Math.round(b.height() / lh * 1000));
                    o.put("b", r);
                }
                tab.put(o);
            }
        }
        JSObject d = new JSObject();
        d.put("lignes", tab);
        return d;
    }

    /**
     * Une part de l'image YUV_420_888 en NV21, un pixel sur `pas`. dim reçoit la largeur et la
     * hauteur copiées (paires).
     */
    private static byte[] nv21(ImageProxy image, Rect r, int pas, int[] dim) {
        ImageProxy.PlaneProxy[] plans = image.getPlanes();
        int cw = (r.width() / pas) & ~1, ch = (r.height() / pas) & ~1;
        dim[0] = cw;
        dim[1] = ch;
        byte[] out = new byte[cw * ch * 3 / 2];
        ByteBuffer y = plans[0].getBuffer();
        int yLigne = plans[0].getRowStride(), yPix = plans[0].getPixelStride();
        if (pas == 1 && yPix == 1) {
            for (int j = 0; j < ch; j++) {
                y.position((r.top + j) * yLigne + r.left);
                y.get(out, j * cw, cw);
            }
        } else {
            for (int j = 0; j < ch; j++) {
                int base = (r.top + j * pas) * yLigne;
                int o = j * cw;
                for (int i = 0; i < cw; i++) out[o + i] = y.get(base + (r.left + i * pas) * yPix);
            }
        }
        ByteBuffer u = plans[1].getBuffer(), v = plans[2].getBuffer();
        int uLigne = plans[1].getRowStride(), uPix = plans[1].getPixelStride();
        int vLigne = plans[2].getRowStride(), vPix = plans[2].getPixelStride();
        int o = cw * ch, x0 = r.left / 2, y0 = r.top / 2;
        for (int j = 0; j < ch / 2; j++) {
            int sy = y0 + j * pas;
            int bu = sy * uLigne, bv = sy * vLigne;
            for (int i = 0; i < cw / 2; i++) {
                int sx = x0 + i * pas;
                out[o++] = v.get(bv + sx * vPix);
                out[o++] = u.get(bu + sx * uPix);
            }
        }
        return out;
    }

    /**
     * La netteté du bas de la carte (là où est la référence) : 99ᵉ centile du gradient, rapporté
     * au contraste, comme nettete() de lecteur.js, mais sans lissage : ses seuils sont à part.
     */
    private static double nettete(byte[] nv21, int w, int h, int rot) {
        // Le bas de la carte redressée, dans l'image brute.
        int x0 = 0, x1 = w, y0 = 0, y1 = h;
        switch (rot) {
            case 90: x0 = w * 2 / 3; break;
            case 180: y1 = h / 3; break;
            case 270: x1 = w / 3; break;
            default: y0 = h * 2 / 3;
        }
        int pas = Math.max(1, Math.min(x1 - x0, y1 - y0) / 300);
        int[] hist = new int[256];
        int n = 0;
        for (int j = y0; j < y1; j += pas) {
            for (int i = x0; i < x1; i += pas) { hist[nv21[j * w + i] & 0xff]++; n++; }
        }
        if (n == 0) return 0;
        int bas = 0, haut = 255, cumul = 0;
        for (int i = 0; i < 256; i++) { cumul += hist[i]; if (cumul > n * 0.02) { bas = i; break; } }
        cumul = 0;
        for (int i = 255; i >= 0; i--) { cumul += hist[i]; if (cumul > n * 0.02) { haut = i; break; } }
        if (haut - bas < 40) return 0;
        double e = 255.0 / (haut - bas) / 2;
        int[] g = new int[256];
        int m = 0;
        for (int j = y0 + 2; j < y1 - 2; j += 2) {
            for (int i = x0 + 2; i < x1 - 2; i += 2) {
                int a = nv21[j * w + i + 1] & 0xff, b = nv21[j * w + i - 1] & 0xff;
                int c = nv21[(j + 1) * w + i] & 0xff, d = nv21[(j - 1) * w + i] & 0xff;
                int p = (int) ((Math.abs(a - b) + Math.abs(c - d)) * e);
                g[Math.min(255, p)]++;
                m++;
            }
        }
        double reste = m * 0.01;
        for (int i = 255; i > 0; i--) { reste -= g[i]; if (reste <= 0) return i; }
        return 0;
    }
}
