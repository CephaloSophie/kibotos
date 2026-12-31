/* Kibôtos mobile — le lecteur de cartes par la caméra.
 *
 * Un viseur plein écran, le cadre d'une carte au milieu. Dès qu'une carte y entre, même mal
 * posée, une rafale de 6 images est prise en une seconde ; un déclic, une petite vibration, et
 * un rideau aux couleurs du thème tombe sur la caméra : l'utilisateur peut relâcher, les images
 * se lisent derrière (themes/<id>/analyse.js, voir « Le rideau »). La carte reconnue entre aussitôt
 * dans le lot (« +1 » en vert) et s'affiche en grand : « Confirmer » la garde, « Annuler »
 * la retire ; puis la carte suivante. Les consignes passent par des couleurs et des gestes,
 * pas par des phrases : on ne lit pas en visant. Architecture : mobile/LECTEUR.md, section 17.
 *
 * Deux moteurs, le même viseur :
 *  - dans l'APK, KbCameraPlugin (Java) : la caméra Android sous la page rendue transparente,
 *    et ML Kit, qui lit toute la carte (nom compris) sur le téléphone, en ~0,1 à 0,3 s ;
 *  - dans un navigateur, getUserMedia et Tesseract.js (servi depuis vendor/ : rien ne vient
 *    d'ailleurs), qui lit la bande de la référence ; l'illustration confirme.
 *
 * Et deux modes, qu'un toucher échange : « Ajouter », tout ce qui précède ; « Vérifier », qui dit
 * si l'on a la carte, parmi toutes ses séries, sans rien ajouter (section « Vérifier », kb/verifier/).
 *
 * Chargé à la demande par kb.js (KB.lecteur.ouvrir).
 */
(function () {
  'use strict';

  var KB = window.KB;
  var VENDOR = KB.racine + 'vendor/tesseract/';

  /* ── La rafale (moteur natif) ── */
  var RAFALE_N = 6, RAFALE_MS = 900;     // 6 images en 0,9 s, la demande de l'architecte
  var PRESENCE_LIGNES = 3;               // lignes de texte dans le cadre : une carte est là
  var PRESENCE_TOURS = 2;                // deux veilles de suite (≈ 0,4 s) avant la rafale
  var SEUIL_FLOU_NATIF = 30;             // netteté de la rafale sous laquelle on conseille de s'éloigner
  var DIFFERENTE_MOTS = 0.3;             // mots communs sous lesquels la carte a changé

  /* ── Le moteur du navigateur ── */
  /* Une carte fait 63 × 88 mm ; la référence est en bas à gauche. Trois bandes, à tour de
     rôle : la carte n'est jamais posée au millimètre, ni toujours à la taille du cadre. */
  var BANDES = [
    { x0: 0.0, x1: 0.62, y0: 0.845, y1: 1.0 },
    { x0: 0.0, x1: 0.62, y0: 0.9, y1: 1.04 },
    { x0: 0.0, x1: 0.62, y0: 0.775, y1: 0.93 }
  ];
  // Hauteur de la bande envoyée au moteur : celle de la caméra, entre ces deux bornes. Réduire
  // une bande de 4K à 170 px ramenait le numéro à 17 px, quand la caméra en donnait 26.
  var HAUTEUR_BANDE_MIN = 170, HAUTEUR_BANDE_MAX = 320;
  var VOTES = 3;                         // la même carte sur 2 lectures des 3 dernières
  var DIFFERENTE = 0.55;                 // corrélation sous laquelle l'image a changé
  var SEUIL_FLOU = 45;                   // sous ce seuil, la bande est floue : voir nettete()
  var VEILLE_MS = 150;                   // la veille, au plus souvent (voir veille())
  var ILLISIBLE_MS = 4500;               // une carte lue sans succès depuis 4,5 s : illisible

  /* ── Commun ── */
  var PAUSE_MS = 120000;                 // la batterie compte (et la chaleur : section 16)
  var BULLE_MS = 2600;
  var RETOUR_MS = 1300;                  // un signal (illisible, floue) reste affiché
  var RIDEAU_MIN = 700;                  // le rideau reste au moins ce temps : plus court, il ferait un éclair
  var RIDEAU_TROUVEE = 280, RIDEAU_RIEN = 420; // sa fin : la carte arrive, ou c'est à refaire
  var RIDEAU_MAX = 9000;                 // sans réponse du moteur, il se relève de lui-même
  var CLICHES_N = 3, CLICHES_MS = 140;   // la rafale du navigateur : trois images de plus, puis le rideau
  var CLE_CAMERA = 'kb.lecteur.camera';
  var LANGUES = ['FR', 'EN', 'DE', 'IT', 'ES', 'PT', 'NL', 'PL', 'RU', 'JA', 'JP', 'KO', 'ZH', 'CN', 'TW', 'ID', 'TH'];

  var etat = null;

  function signaler(type, detail) {
    try { window.dispatchEvent(new CustomEvent('kb-lecteur', { detail: Object.assign({ type: type }, detail || {}) })); } catch (e) { /* rien */ }
  }
  function lireRetenu(cle) { try { return localStorage.getItem(cle); } catch (x) { return null; } }
  function retenir(cle, valeur) { try { localStorage.setItem(cle, valeur); } catch (x) { /* navigation privée */ } }
  function plugin() { return KB.lecteur.natif(); }

  /* ───────── Le moteur ───────── */
  var moteur = null;
  function simd() {
    try {
      return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
    } catch (e) { return false; }
  }
  function chargerScript(src) {
    return new Promise(function (ok, ko) {
      if (window.Tesseract) { ok(); return; }
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { ok(); };
      s.onerror = function () { ko(new Error('Moteur de lecture introuvable')); };
      document.head.appendChild(s);
    });
  }
  function preparerMoteur() {
    if (moteur) return moteur;
    moteur = chargerScript(VENDOR + 'tesseract.min.js').then(function () {
      return window.Tesseract.createWorker('eng', 1, {
        workerPath: VENDOR + 'worker.min.js',
        corePath: VENDOR + (simd() ? 'tesseract-core-simd-lstm.js' : 'tesseract-core-lstm.js'),
        langPath: VENDOR.replace(/\/$/, ''),
        workerBlobURL: false,
        // Les données sont livrées décompressées : l'APK retire l'extension « .gz » (tools/vendor.mjs).
        gzip: false
      });
    }).then(function (w) {
      return w.setParameters({
        tessedit_pageseg_mode: '6',
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/',
        user_defined_dpi: '300'
      }).then(function () { return w; });
    });
    moteur.catch(function () { moteur = null; });
    return moteur;
  }

  /* ───────── Ce que l'on sait de la série affichée ───────── */
  function pad3(n) { return String(n).padStart(3, '0'); }
  function connaissance() {
    var K = window.KIBOTOS || {};
    var serie = (K.series || []).find(function (s) { return s.id === K.currentSeriesId; }) || (K.series || [])[0] || {};
    var parNumero = new Map(), generiques = [], totaux = new Set();
    (K.cards || []).forEach(function (c) {
      var m = String(c.number || '').replace(/\s+/g, '').match(/^(\d+)\/(\d+)$/);
      if (m) { parNumero.set(Number(m[1]) + '/' + Number(m[2]), c); totaux.add(Number(m[2])); }
      else if (String(c.number || '').length >= 4) generiques.push({ cle: String(c.number).replace(/\s+/g, '').toUpperCase(), carte: c });
    });
    var codes = (K.series || []).map(function (s) { return String(s.code || '').toUpperCase(); }).filter(Boolean);
    return {
      serie: serie,
      code: String(serie.code || '').toUpperCase(),
      langue: String(serie.language || '').toUpperCase(),
      parNumero: parNumero, generiques: generiques, totaux: totaux, codes: codes,
      cartes: K.cards || [],
      parId: new Map((K.cards || []).map(function (c) { return [String(c.id), c]; }))
    };
  }

  /* ───────── Lire le texte ───────── */
  // Ce que le moteur confond dans un numéro italique d'une dizaine de pixels.
  var CHIFFRES = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', T: '1', J: '1', Z: '2', S: '5', G: '6', B: '8', A: '4' };
  var VOISINS = { 0: '9683', 1: '74', 2: '7', 3: '8095', 4: '1', 5: '63', 6: '0985', 7: '12', 8: '0963', 9: '0683' };
  var RE_NUMERO = /([0-9A-Z]{1,4})\s*\/\s*([0-9A-Z]{2,4})/g;
  var RE_SANS_BARRE = /([0-9A-Z]{2,3}) +([0-9]{3})(?![0-9])/g;
  var RE_BARRE_LUE = /([0-9A-Z]{2,3})[71LI|]([0-9]{3})(?![0-9])/g;   // « 6757103 » : la barre lue comme un 7
  function chiffres(s) { return s.replace(/[OQDUILTJZSGBA]/g, function (c) { return CHIFFRES[c]; }); }
  function distance(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 1) return 2;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[a.length][b.length];
  }
  /** Le chiffre lu, et ceux qu'il peut cacher, un seul à la fois. */
  function variantes(n) {
    var out = [n];
    for (var i = 0; i < n.length; i++) {
      (VOISINS[n[i]] || '').split('').forEach(function (v) { out.push(n.slice(0, i) + v + n.slice(i + 1)); });
    }
    return out;
  }
  /** Le total imprimé (« 103 »), ramené à un total connu de la série. */
  function totalConnu(brut, savoir) {
    var t = chiffres(brut.slice(0, 3));
    if (!/^\d+$/.test(t)) return null;
    if (savoir.totaux.has(Number(t))) return Number(t);
    var v = variantes(t).slice(1).find(function (x) { return savoir.totaux.has(Number(x)); });
    return v ? Number(v) : null;
  }
  /** Le code de série et la langue, dans ce qui précède le numéro : « J DLR FR ». */
  function codeEtLangue(avant, savoir) {
    var t = avant.replace(/[^A-Z0-9]+/g, ' ').trim();
    var res = { code: null, langue: null, autreCode: null };
    if (!t) return res;
    var mots = t.split(' ');
    var colle = t.replace(/ /g, '');
    var c = savoir.code;
    if (c) {
      var i = colle.lastIndexOf(c);
      if (i < 0) {
        // À une lettre près : « OLR » pour « DLR ».
        for (var k = Math.max(0, colle.length - c.length - 3); k <= colle.length - c.length + 1 && i < 0; k++) {
          var bout = colle.substr(k, c.length);
          if (c.length >= 3 && bout.length === c.length && distance(bout, c) <= 1) i = k;
        }
      }
      if (i >= 0) {
        res.code = c;
        var suite = colle.slice(i + c.length, i + c.length + 2);
        if (LANGUES.indexOf(suite) >= 0) res.langue = suite;
        return res;
      }
    }
    // Un autre code connu du compte, lu tel quel.
    mots.forEach(function (m) {
      savoir.codes.forEach(function (code) {
        if (code && code !== c && (m === code || m.indexOf(code) === 0)) {
          res.autreCode = code;
          var suite = m.slice(code.length, code.length + 2);
          if (LANGUES.indexOf(suite) >= 0) res.langue = suite;
        }
      });
    });
    return res;
  }

  /**
   * Le numéro et le total lus tels qu'ils sont imprimés, chiffre pour chiffre :
   * « 007/103 », pas « 07/103 », ni « OO7/103 », ni « T25/103 » (125 ou 025 ?).
   */
  function lectureExacte(brutN, brutT, savoir) {
    var n = (brutN.match(/\d+$/) || [''])[0], t = (brutT.match(/^\d+/) || [''])[0];
    if (!n || !t) return null;
    // Le symbole de rareté « ● », collé au total, se lit « 0 » : « 072/1280 ».
    if (!savoir.totaux.has(Number(t)) && /0$/.test(t) && savoir.totaux.has(Number(t.slice(0, -1)))) t = t.slice(0, -1);
    var c = savoir.parNumero.get(Number(n) + '/' + Number(t));
    if (!c) return null;
    // Une lettre qui peut être un chiffre, collée devant : « T25 » est-il 025 ou 125 ?
    // Ambigu seulement si cet autre numéro existe (« D072 » ne peut être que 072).
    var avant = brutN.charAt(brutN.length - n.length - 1);
    if (avant && CHIFFRES[avant]) {
      var plus = savoir.parNumero.get(Number(CHIFFRES[avant] + n) + '/' + Number(t));
      if (plus && plus !== c) return null;
    }
    var imprime = String(c.number).replace(/\s+/g, '').split('/');
    return imprime[0] === n && imprime[1] === t ? c : null;
  }

  /**
   * Une lecture → les cartes qu'elle peut désigner. Le texte ne tranche pas
   * seul : « T25 » se lit 125, et 016 alterne avec 019 sur la même image.
   * Il propose des candidats (le numéro lu, ses voisins à un chiffre près),
   * l'image de la carte choisit (decider).
   */
  function analyser(texte, savoir) {
    var t = String(texte || '').toUpperCase();
    var res = { candidats: [], exactes: [], totalVu: false, sur: false, autre: null, brut: null };
    var vus = new Map();
    function proposer(carte, exact) {
      var id = String(carte.id), deja = vus.get(id);
      if (!deja) { deja = { carte: carte, exact: false }; vus.set(id, deja); res.candidats.push(deja); }
      if (exact) deja.exact = true;
    }
    function numeros(brutN, total, debut) {
      // Les 3 derniers signes avant la barre, puis 2, puis 1 : « T25 » peut être 125 ou 25.
      for (var k = Math.min(3, brutN.length); k >= 1; k--) {
        var n = chiffres(brutN.slice(-k));
        if (!/^\d+$/.test(n)) continue;
        variantes(n).forEach(function (v, i) {
          var c = savoir.parNumero.get(Number(v) + '/' + total);
          if (c) proposer(c, i === 0 && k === 3 && debut);
        });
      }
    }
    var m;
    RE_NUMERO.lastIndex = 0;
    while ((m = RE_NUMERO.exec(t))) {
      var total = totalConnu(m[2], savoir);
      if (!res.brut) res.brut = m[0];
      var debutLigne = t.lastIndexOf('\n', m.index) + 1;
      var cl = codeEtLangue(t.slice(Math.max(debutLigne, m.index - 14), m.index), savoir);
      var n = chiffres(m[1].slice(-3));
      if (total === null) {
        // Le code d'une autre de vos séries, avec son propre total : on dit laquelle.
        var totalLu = chiffres(m[2].slice(0, 3));
        if (cl.autreCode && /^\d+$/.test(n) && /^\d+$/.test(totalLu) && !res.autre) {
          res.autre = cl.autreCode + '-' + (cl.langue || savoir.langue || '').toLowerCase() + '-' + pad3(Number(n)) + '/' + pad3(Number(totalLu));
        }
        continue;
      }
      res.totalVu = true;
      var langueDifferente = cl.langue && savoir.langue && cl.langue !== savoir.langue && !(cl.langue === 'JP' && savoir.langue === 'JA');
      if (cl.autreCode || langueDifferente) {
        if (/^\d+$/.test(n) && !res.autre) {
          res.autre = (cl.autreCode || savoir.code) + '-' + (cl.langue || savoir.langue || '').toLowerCase() + '-' + pad3(Number(n)) + '/' + pad3(total);
        }
        continue;
      }
      if (cl.code) res.sur = true;
      var exacte = lectureExacte(m[1], m[2], savoir);
      if (exacte && res.exactes.indexOf(exacte) < 0) res.exactes.push(exacte);
      numeros(m[1], total, true);
    }
    // La barre oblique perdue : « 434 103 », seulement si le total est connu tel quel.
    RE_SANS_BARRE.lastIndex = 0;
    while ((m = RE_SANS_BARRE.exec(t))) {
      if (!savoir.totaux.has(Number(m[2]))) continue;
      res.totalVu = true;
      if (!res.brut) res.brut = m[0];
      numeros(m[1], Number(m[2]), false);
    }
    RE_BARRE_LUE.lastIndex = 0;
    while ((m = RE_BARRE_LUE.exec(t))) {
      if (!savoir.totaux.has(Number(m[2]))) continue;
      res.totalVu = true;
      // « 1097128 » : numéro et total gardent leur longueur imprimée, la barre ne peut être qu'au milieu.
      var exacteBarre = lectureExacte(m[1], m[2], savoir);
      if (exacteBarre && res.exactes.indexOf(exacteBarre) < 0) res.exactes.push(exacteBarre);
      numeros(m[1], Number(m[2]), false);
    }
    // Séries numérotées autrement (« OP01-001 ») : le numéro tel qu'imprimé.
    if (savoir.generiques.length) {
      var compact = t.replace(/\s+/g, '');
      savoir.generiques.forEach(function (x) {
        if (compact.indexOf(x.cle) < 0) return;
        proposer(x.carte, true);
        if (res.exactes.indexOf(x.carte) < 0) res.exactes.push(x.carte);
        res.brut = res.brut || x.cle;
      });
    }
    if (res.candidats.length) res.autre = null;
    return res;
  }


  /* ───────── Le nom imprimé, et la décision sur une rafale (moteur natif) ───────── */
  /* ML Kit lit toute la carte : le nom, en gros en haut, se lit bien mieux que le numéro de
     1,2 mm. Le numéro désigne la carte, le nom le confirme ; l'un sans l'autre ne fait que
     proposer, et l'utilisateur confirme toujours d'un toucher. */
  function normal(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
  }
  function indexNoms(savoir) {
    if (savoir.noms) return savoir.noms;
    var m = new Map();
    savoir.cartes.forEach(function (c) {
      var n = normal(c.name);
      if (n.length < 3) return;
      if (!m.has(n)) m.set(n, []);
      m.get(n).push(c);
    });
    savoir.noms = Array.from(m, function (x) { return { nom: x[0], cartes: x[1] }; });
    return savoir.noms;
  }
  /** Levenshtein, arrêté dès que max est dépassé. */
  function ecartMots(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var avant = [], i, j;
    for (j = 0; j <= b.length; j++) avant[j] = j;
    for (i = 1; i <= a.length; i++) {
      var ligne = [i], mini = i;
      for (j = 1; j <= b.length; j++) {
        ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (ligne[j] < mini) mini = ligne[j];
      }
      if (mini > max) return max + 1;
      avant = ligne;
    }
    return avant[b.length];
  }
  /** Les cartes dont le nom est écrit sur cette ligne (« Giratina PV130 », « Lanterne Aventure »). */
  function nomsLus(ligne, savoir) {
    var l = normal(ligne).replace(/(PV|HP)?\d+$/, '');
    if (l.length < 3) return [];
    var out = [];
    indexNoms(savoir).forEach(function (x) {
      var n = x.nom, ok = l === n;
      if (!ok && n.length >= 6) ok = l.indexOf(n) >= 0;
      if (!ok && n.length >= 5) ok = ecartMots(l, n, n.length >= 9 ? 2 : 1) <= (n.length >= 9 ? 2 : 1);
      if (ok) out.push.apply(out, x.cartes);
    });
    return out;
  }
  /** Ce qu'une image de la rafale dit : la référence lue, et les noms (en haut de la carte). */
  function lireImage(d, savoir) {
    if (d.lu) return d.lu;
    var lignes = d.lignes || [];
    var lu = analyser(lignes.map(function (l) { return l.t; }).join('\n'), savoir);
    var noms = new Map();
    lignes.forEach(function (l) {
      // Le nom est en haut, et en gros : « Évolution de Pichu », plus petit, ne compte pas.
      var b = l.b;
      if (b && (b[1] > 250 || b[3] < 18)) return;
      nomsLus(l.t, savoir).forEach(function (c) { noms.set(String(c.id), c); });
    });
    d.lu = { lu: lu, noms: noms, n: lignes.length };
    return d.lu;
  }
  /**
   * Les images lues de la rafale → une carte, ou rien. « sure » arrête la rafale aussitôt ;
   * à la fin (final), on accepte moins, puisque l'utilisateur confirme de toute façon.
   * Un numéro lu que le nom contredit n'est jamais retenu (147 lu « 157 », section 15).
   */
  function identifier(lectures, savoir, final) {
    var stats = new Map(), autres = {}, nomsVus = new Map();
    var st = function (c) {
      var id = String(c.id);
      if (!stats.has(id)) stats.set(id, { carte: c, ex: 0, cand: 0, nom: 0 });
      return stats.get(id);
    };
    lectures.forEach(function (d) {
      var r = lireImage(d, savoir);
      if (r.lu.autre) autres[r.lu.autre] = (autres[r.lu.autre] || 0) + 1;
      r.lu.exactes.forEach(function (c) { st(c).ex++; });
      r.lu.candidats.forEach(function (x) { st(x.carte).cand++; });
      r.noms.forEach(function (c) { st(c).nom++; nomsVus.set(String(c.id), c); });
    });
    var liste = Array.from(stats.values());
    var avecNumero = liste.filter(function (s) { return s.ex > 0; });
    var lesDeux = avecNumero.filter(function (s) { return s.nom > 0; });
    if (lesDeux.length === 1) return { carte: lesDeux[0].carte, sure: true, mode: 'numero+nom' };
    if (avecNumero.length === 1 && avecNumero[0].ex >= 2 && !nomsVus.size) return { carte: avecNumero[0].carte, sure: true, mode: 'numero' };
    var autre = Object.keys(autres).filter(function (k) { return autres[k] >= 2; })[0];
    if (autre && !avecNumero.length && !nomsVus.size) return { autre: autre, sure: true };
    if (!final) return null;
    var procheEtNom = liste.filter(function (s) { return s.nom > 0 && s.cand > 0; });
    if (procheEtNom.length === 1) return { carte: procheEtNom[0].carte, mode: 'nom+proche' };
    if (avecNumero.length === 1 && !nomsVus.size) return { carte: avecNumero[0].carte, mode: 'numero-une-fois' };
    if (nomsVus.size === 1) {
      var seul = st(nomsVus.values().next().value);
      // Le nom, seul de la série à le porter : il l'emporte sur un numéro mal lu s'il est lu deux fois.
      if (!avecNumero.length || seul.nom >= 2) return { carte: seul.carte, mode: 'nom' };
    }
    if (autre) return { autre: autre };
    return null;
  }
  /** Les mots d'une veille : pour voir que la carte a changé sans quitter le cadre. */
  function motsDe(lignes) {
    var m = new Set();
    (lignes || []).forEach(function (l) {
      String(l.t || '').split(/\s+/).forEach(function (w) { w = normal(w); if (w.length >= 3) m.add(w); });
    });
    return m;
  }
  function communs(a, b) {
    if (!a || !b || !a.size || !b.size) return 0;
    var n = 0;
    a.forEach(function (w) { if (b.has(w)) n++; });
    return n / Math.min(a.size, b.size);
  }

  /* ───────── Reconnaître l'image ───────── */
  // L'illustration, en couleur : sur le banc d'essai, c'est la zone qui sépare
  // le mieux une carte des 140 autres de sa série (LECTEUR.md).
  var ZONE = { x: 0.06, y: 0.10, w: 0.88, h: 0.45 };
  var SIG_L = 16, SIG_H = 10;
  var SEUIL_IMAGE = 0.45, MARGE_IMAGE = 0.05;          // texte et image d'accord
  var SEUIL_SEULE = 0.62, MARGE_SEULE = 0.15;          // le total seul lu, l'image tranche
  var SEUIL_CANDIDAT = 0.5, MARGE_CANDIDAT = 0.08;     // série pas encore toute chargée
  var SEUIL_SUGGERE = 0.7, MARGE_SUGGEREE = 0.2;       // rien de lu : l'image propose, l'utilisateur décide
  var SUGGERE_APRES = 10;                              // tours de veille (≈ 1,5 s) avant de proposer
  var DECK_MAX = 400;                                  // au-delà, seulement les candidats

  function signature(source, sx, sy, sw, sh, toile) {
    toile.width = SIG_L; toile.height = SIG_H;
    var ctx = toile.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, SIG_L, SIG_H);
    var d = ctx.getImageData(0, 0, SIG_L, SIG_H).data, n = SIG_L * SIG_H, v = new Float32Array(n * 3);
    for (var k = 0; k < 3; k++) {
      var s = 0, q = 0, i;
      for (i = 0; i < n; i++) { v[k * n + i] = d[i * 4 + k]; s += d[i * 4 + k]; }
      var moy = s / n;
      for (i = 0; i < n; i++) { v[k * n + i] -= moy; q += v[k * n + i] * v[k * n + i]; }
      var et = Math.sqrt(q / n) || 1;
      for (i = 0; i < n; i++) v[k * n + i] /= et;
    }
    return v;
  }
  function correlation(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i] * b[i];
    return s / a.length;
  }

  var references = new Map();   // id de carte → promesse de signature (null : pas de visuel lisible)
  var pretes = new Map();        // id de carte → signature, une fois chargée
  function reference(carte) {
    var id = String(carte.id);
    if (references.has(id)) return references.get(id);
    var p = new Promise(function (ok) {
      var src = carte.image;
      if (!src || src.indexOf('sans-visuel') >= 0) { ok(null); return; }
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          ok(signature(img, ZONE.x * w, ZONE.y * h, ZONE.w * w, ZONE.h * h, document.createElement('canvas')));
        } catch (e) { ok(null); }
      };
      img.onerror = function () { ok(null); };
      // Une adresse à part : la copie en cache, prise sans CORS par le thème, rendrait la toile illisible.
      img.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'kbl=1';
    });
    references.set(id, p);
    p.then(function (sig) { pretes.set(id, sig); });
    return p;
  }
  function precharger(e) {
    var cartes = e.savoir.cartes;
    if (cartes.length > DECK_MAX) return;
    var file = cartes.slice(), enCours = 0;
    function suite() {
      if (etat !== e) return;
      if (!file.length && !enCours) { e.deckPret = true; signaler('images', { cartes: cartes.length }); return; }
      while (enCours < 4 && file.length) {
        enCours++;
        reference(file.shift()).then(function () { enCours--; suite(); });
      }
    }
    suite();
  }

  /** Le texte propose, l'image confirme : une carte, ou rien. */
  function decider(lu, cam, e) {
    var candidats = lu ? lu.candidats : [];
    candidats.forEach(function (x) { reference(x.carte); });
    var note = function (c) { var sig = pretes.get(String(c.id)); return sig ? correlation(cam, sig) : null; };
    if (e.deckPret) {
      var t1 = null, s1 = -2, s2 = -2;
      e.savoir.cartes.forEach(function (c) {
        var s = note(c);
        if (s === null) return;
        if (s > s1) { s2 = s1; s1 = s; t1 = c; } else if (s > s2) s2 = s;
      });
      if (t1) {
        var dansTexte = candidats.some(function (x) { return x.carte === t1; });
        if (dansTexte && s1 >= SEUIL_IMAGE && s1 - s2 >= MARGE_IMAGE) return { carte: t1, mode: 'texte+image', s: s1, marge: s1 - s2 };
        if (lu && lu.totalVu && s1 >= SEUIL_SEULE && s1 - s2 >= MARGE_SEULE) return { carte: t1, mode: 'image', s: s1, marge: s1 - s2 };
      }
    } else if (candidats.length) {
      var notes = candidats.map(function (x) { return { carte: x.carte, s: note(x.carte) }; })
        .filter(function (x) { return x.s !== null; }).sort(function (a, b) { return b.s - a.s; });
      if (notes.length && notes.length === candidats.length) {
        var m = notes.length > 1 ? notes[0].s - notes[1].s : 1;
        if (notes[0].s >= SEUIL_CANDIDAT && m >= MARGE_CANDIDAT) return { carte: notes[0].carte, mode: 'candidats', s: notes[0].s, marge: m };
      }
    }
    // Une carte sans visuel : le texte seul, numéro exact et code de la série lus ensemble.
    var exacts = candidats.filter(function (x) { return x.exact; });
    if (lu && lu.sur && exacts.length === 1 && pretes.has(String(exacts[0].carte.id)) && pretes.get(String(exacts[0].carte.id)) === null) {
      return { carte: exacts[0].carte, mode: 'texte', s: 0, marge: 0 };
    }
    return null;
  }


  /* ───────── Image ───────── */
  /** La part de l'image vidéo sous un élément, malgré object-fit: cover (et le zoom de l'écran). */
  function sousElement(video, element) {
    var b = video.getBoundingClientRect(), r = element.getBoundingClientRect();
    var vw = video.videoWidth, vh = video.videoHeight;
    var s = Math.max(b.width / vw, b.height / vh);
    var ox = (b.width - vw * s) / 2, oy = (b.height - vh * s) / 2;
    return { x: (r.left - b.left - ox) / s, y: (r.top - b.top - oy) / s, w: r.width / s, h: r.height / s };
  }
  function largeurSource(s) { return s.videoWidth || s.naturalWidth || s.width || 0; }
  function hauteurSource(s) { return s.videoHeight || s.naturalHeight || s.height || 0; }
  function borner(z, source) {
    var x = Math.max(0, z.x), y = Math.max(0, z.y);
    return { x: x, y: y, w: Math.max(1, Math.min(largeurSource(source), z.x + z.w) - x), h: Math.max(1, Math.min(hauteurSource(source), z.y + z.h) - y) };
  }
  /**
   * La netteté d'une bande : la pente des bords les plus francs (1 % des pixels), après un
   * léger lissage qui efface le grain du capteur, sur une échelle de 0 à 255. Mesurée sur
   * des bandes de texte de 22 à 30 px : nettes, 83 à 115 ; flou de 2,5 px, 45 à 50 ; les
   * bandes floues du téléphone de l'architecte, 15 à 24. Sans contraste (table vide, rien
   * dans le cadre), il n'y a rien à juger : null.
   */
  function nettete(gris, w, h, bas, haut) {
    if (haut - bas < 40 || w < 4 || h < 4) return null;
    var lisse = new Float32Array(w * h), ligne = new Float32Array(w * h), x, y, i;
    for (y = 0; y < h; y++) {
      for (x = 1; x < w - 1; x++) { i = y * w + x; ligne[i] = gris[i - 1] + gris[i] + gris[i + 1]; }
    }
    for (y = 1; y < h - 1; y++) {
      for (x = 1; x < w - 1; x++) { i = y * w + x; lisse[i] = (ligne[i - w] + ligne[i] + ligne[i + w]) / 9; }
    }
    var e = 255 / (haut - bas), hist = new Uint32Array(256), n = 0;
    for (y = 2; y < h - 2; y++) {
      for (x = 2; x < w - 2; x++) {
        i = y * w + x;
        var p = (Math.abs(lisse[i + 1] - lisse[i - 1]) + Math.abs(lisse[i + w] - lisse[i - w])) * e / 2;
        hist[p > 255 ? 255 : p | 0]++;
        n++;
      }
    }
    var reste = n * 0.01;
    for (i = 255; i > 0; i--) { reste -= hist[i]; if (reste <= 0) return i; }
    return 0;
  }
  /** La bande de la référence, en niveaux de gris contrastés ; inversée une fois sur deux
      (le code est clair sur sombre, le numéro sombre sur clair). */
  function bande(video, zone, toile, inverser, hauteur) {
    var z = borner(zone, video);
    var h = typeof hauteur === 'number' ? hauteur : Math.round(Math.min(hauteur.max, Math.max(hauteur.min, z.h)));
    var w = Math.round(h * z.w / z.h);
    toile.width = w; toile.height = h;
    // Sans « willReadFrequently » : la toile reste sur le processeur graphique, qui ne recopie
    // que la part de l'image 4K qu'on lui demande ; sinon, c'est l'image entière, à chaque fois.
    var ctx = toile.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, z.x, z.y, z.w, z.h, 0, 0, w, h);
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, gris = new Uint8ClampedArray(n), hist = new Uint32Array(256), i;
    for (i = 0; i < n; i++) { var g = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000; gris[i] = g; hist[gris[i]]++; }
    // Étirement entre les 2 % les plus sombres et les 2 % les plus clairs.
    var bas = 0, haut = 255, cumul = 0;
    for (i = 0; i < 256; i++) { cumul += hist[i]; if (cumul > n * 0.02) { bas = i; break; } }
    cumul = 0;
    for (i = 255; i >= 0; i--) { cumul += hist[i]; if (cumul > n * 0.02) { haut = i; break; } }
    toile.nettete = nettete(gris, w, h, bas, haut);
    var e = 255 / Math.max(1, haut - bas);
    for (i = 0; i < n; i++) {
      var v = (gris[i] - bas) * e;
      if (inverser) v = 255 - v;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return toile;
  }

  /* ───────── Le viseur ───────── */
  var ICONES = {
    fermer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    lampe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4.5l-1.2 8.5h-2.6l-1.2-8.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    valider: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    annuler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    carte: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 18h4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    tenir: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    analyse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M4 12h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    loin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v6M9 6l3-3 3 3M12 21v-6M9 18l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="10" width="10" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    illisible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    suivante: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="9" height="14" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 11h6M18.5 8.5 21 11l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    autre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 11v4M12 17.5v.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    plein: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 6V4.5h8V6M8 12.5h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    cible: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    clavier: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M6 13.5h1M17 13.5h1M9 13.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  /* Ce que dit chaque état : une couleur, une icône, un ou deux mots. */
  var ETATS = {
    prepare: { icone: 'analyse', mot: 'Préparation…' },
    cherche: { icone: 'carte', mot: 'Visez une carte' },
    vise: { icone: 'tenir', mot: 'Ne bougez plus' },
    analyse: { icone: 'analyse', mot: 'Analyse…' },
    lue: { icone: 'valider', mot: 'Reconnue' },
    floue: { icone: 'loin', mot: 'Plus loin' },
    illisible: { icone: 'illisible', mot: 'Illisible, on réessaie' },
    sombre: { icone: 'lampe', mot: 'Trop sombre' },
    suivante: { icone: 'suivante', mot: 'Carte suivante' },
    autre: { icone: 'autre', mot: 'Autre série' },
    plein: { icone: 'plein', mot: 'Lot plein' },
    pause: { icone: 'carte', mot: 'En pause' },
    refus: { icone: 'annuler', mot: 'Caméra indisponible' },
    la: { icone: 'valider', mot: 'Vous l’avez' },
    manque: { icone: 'cible', mot: 'Il vous la manque' },
    hors: { icone: 'carte', mot: 'Vous ne l’avez pas' }
  };

  var STYLE = [
    /* Les polices de certains thèmes (Arcade, en pixels) n'ont ni ligatures ni gras : « fi » y
       devenait un autre signe, et le gras simulé fermait le C (« Confirmer » lu « OonArmer »). */
    ':host{all:initial;position:fixed;inset:0;z-index:2147483000;display:block;font-family:var(--lecteur-police,"KB Inter",system-ui,sans-serif);font-variant-ligatures:none;font-synthesis:none;',
    '--a:var(--lecteur-accent,#FFD60A);--f:var(--lecteur-fond,#14161d);--e:var(--lecteur-encre,#f5f6f8);--r:var(--lecteur-rayon,16px);',
    '--b:var(--lecteur-bouton,var(--a));--be:var(--lecteur-bouton-encre,#111);',
    /* Vert : ajoutée ; orange : à refaire ; bleu : ailleurs. Les mêmes dans les sept thèmes, pour qu'ils se lisent d'un coup d'œil. */
    '--ok:#22C55E;--ok-fonce:#15803D;--att:#FF9F1C;--autre:#60A5FA;--c:#fff;',
    '--haut:max(10px,env(safe-area-inset-top));--bas:max(10px,env(safe-area-inset-bottom));color:#fff}',
    '*{box-sizing:border-box}',
    '[hidden]{display:none!important}',
    'button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    'button:focus-visible{outline:3px solid var(--a);outline-offset:2px}',
    'svg{display:block}',
    '.viseur{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none}',
    '.scene{position:absolute;inset:0;background:#000}',
    '.natif .scene{background:transparent}',
    'video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}',
    /* Le cadre : hors de lui, l'image est voilée. */
    '.cadre{position:absolute;left:50%;top:calc(var(--haut) + 46%);height:min(47svh,calc(76vw * 88 / 63));aspect-ratio:63/88;transform:translate(-50%,-56%);border-radius:4.6%/3.3%;box-shadow:0 0 0 100vmax rgba(4,6,10,.56);transition:box-shadow .35s ease}',
    '.viseur[data-etat="vise"],.viseur[data-etat="analyse"]{--c:var(--a)}',
    '.viseur[data-etat="lue"]{--c:var(--ok)}',
    '.viseur[data-etat="floue"],.viseur[data-etat="illisible"],.viseur[data-etat="sombre"],.viseur[data-etat="plein"]{--c:var(--att)}',
    '.viseur[data-etat="autre"]{--c:var(--autre)}',
    '.coin{position:absolute;width:24%;aspect-ratio:1;border:0 solid var(--c);transition:border-color .25s,transform .35s cubic-bezier(.2,.9,.3,1.3)}',
    '.coin.hg{left:-4px;top:-4px;border-left-width:5px;border-top-width:5px;border-top-left-radius:16px}',
    '.coin.hd{right:-4px;top:-4px;border-right-width:5px;border-top-width:5px;border-top-right-radius:16px}',
    '.coin.bg{left:-4px;bottom:-4px;border-left-width:5px;border-bottom-width:5px;border-bottom-left-radius:16px}',
    '.coin.bd{right:-4px;bottom:-4px;border-right-width:5px;border-bottom-width:5px;border-bottom-right-radius:16px}',
    /* Cherche : le cadre respire. */
    '.viseur[data-etat="cherche"] .coin{animation:respire 2.2s ease-in-out infinite}',
    '@keyframes respire{50%{transform:scale(.94);opacity:.75}}',
    /* Vise : les coins se resserrent sur la carte. */
    '.viseur[data-etat="vise"] .coin{transform:scale(.9)}',
    /* Plus loin : les coins s’écartent, comme la carte qui doit rapetisser. */
    '.viseur[data-etat="floue"] .coin.hg{animation:loin-hg 1s ease-in-out infinite}',
    '.viseur[data-etat="floue"] .coin.hd{animation:loin-hd 1s ease-in-out infinite}',
    '.viseur[data-etat="floue"] .coin.bg{animation:loin-bg 1s ease-in-out infinite}',
    '.viseur[data-etat="floue"] .coin.bd{animation:loin-bd 1s ease-in-out infinite}',
    '@keyframes loin-hg{50%{transform:translate(14px,14px)}}@keyframes loin-hd{50%{transform:translate(-14px,14px)}}',
    '@keyframes loin-bg{50%{transform:translate(14px,-14px)}}@keyframes loin-bd{50%{transform:translate(-14px,-14px)}}',
    /* Illisible : le cadre dit non de la tête. */
    '.viseur[data-etat="illisible"] .cadre{animation:non .5s ease-in-out 2}',
    '@keyframes non{20%{margin-left:-10px}50%{margin-left:10px}80%{margin-left:-5px}}',
    /* Reconnue : le cadre s’allume en vert. */
    '.viseur[data-etat="lue"] .cadre{box-shadow:0 0 0 100vmax rgba(4,6,10,.62),0 0 0 5px var(--ok),0 0 46px 10px color-mix(in srgb,var(--ok) 70%,transparent)}',
    /* Carte suivante : une petite carte sort du cadre par la droite. */
    '.sortie{position:absolute;left:50%;top:50%;width:26%;aspect-ratio:63/88;border-radius:8%/6%;border:3px solid #fff;background:rgba(255,255,255,.16);transform:translate(-50%,-50%);opacity:0}',
    '.viseur[data-etat="suivante"] .sortie{animation:sortie 1.3s cubic-bezier(.5,0,.6,1) infinite}',
    '@keyframes sortie{0%{opacity:0;transform:translate(-50%,-50%)}20%{opacity:1}80%{opacity:0;transform:translate(120%,-50%) rotate(14deg)}100%{opacity:0}}',
    /* Le balayage de l’analyse. */
    '.balayage{position:absolute;left:2%;right:2%;height:24%;top:-4%;opacity:0;pointer-events:none;',
    'background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--c) 28%,transparent) 80%,color-mix(in srgb,var(--c) 70%,transparent));border-bottom:3px solid var(--c);border-radius:2px;filter:drop-shadow(0 0 8px var(--c))}',
    '.viseur[data-etat="vise"] .balayage,.viseur[data-etat="analyse"] .balayage{opacity:1;animation:balaie 1.05s cubic-bezier(.45,0,.55,1) infinite alternate}',
    '@keyframes balaie{from{top:-4%}to{top:80%}}',
    /* La jauge de la rafale : le temps qu’il faut tenir. */
    '.jauge{position:absolute;left:8%;right:8%;bottom:-18px;height:5px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;opacity:0;transition:opacity .2s}',
    '.jauge i{position:absolute;inset:0;background:var(--c);transform-origin:left;transform:scaleX(0)}',
    '.viseur[data-etat="vise"] .jauge{opacity:1}',
    '.viseur[data-etat="vise"] .jauge i{animation:jauge var(--duree,1.5s) linear forwards}',
    '@keyframes jauge{to{transform:scaleX(1)}}',
    /* La pastille d’état, sous le cadre : une icône, deux mots. */
    '.pastille{position:absolute;left:50%;top:calc(var(--haut) + 46% + min(47svh,calc(76vw * 88 / 63)) * .44 + 30px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;',
    'padding:9px 16px 9px 12px;border-radius:999px;background:rgba(4,6,10,.74);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-size:16px;font-weight:700;letter-spacing:.01em;white-space:nowrap;',
    'box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--c) 75%,transparent);transition:box-shadow .25s}',
    '.pastille svg{width:22px;height:22px;color:var(--c)}',
    '.viseur[data-etat="analyse"] .pastille svg{animation:pulse .9s ease-in-out infinite}',
    '@keyframes pulse{50%{opacity:.35}}',
    /* Barre du haut. */
    '.haut{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:var(--haut) 12px 0;z-index:3}',
    '.rond{width:48px;height:48px;flex:none;border-radius:999px;background:rgba(4,6,10,.62);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);display:inline-flex;align-items:center;justify-content:center}',
    '.rond svg{width:24px;height:24px}',
    '.rond[aria-pressed="true"]{background:var(--a);color:#111}',
    '.viseur[data-etat="sombre"] .lampe:not([aria-pressed="true"]){animation:appel 1s ease-in-out infinite;color:var(--att)}',
    '@keyframes appel{50%{box-shadow:0 0 0 8px color-mix(in srgb,var(--att) 45%,transparent)}}',
    '.scans{flex:none;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.55);font-size:12px;font-weight:700;white-space:nowrap}',
    '.serie{position:absolute;left:16px;right:16px;top:calc(var(--haut) + 54px);z-index:2;text-align:center;font-size:13px;font-weight:700;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    /* Ajouter ou vérifier : le même viseur. */
    '.modes{flex:1;min-width:0;max-width:260px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;padding:3px;border-radius:999px;background:rgba(4,6,10,.72)}',
    '.modes button{min-height:42px;border-radius:999px;font-size:14px;font-weight:700;color:#fff}',
    '.modes button[aria-checked="true"]{background:var(--a);color:#111}',
    /* La bulle « +1 » : une seule à la fois, la nouvelle chasse l’ancienne. */
    '.bulle{position:absolute;left:50%;top:calc(var(--haut) + 62px);z-index:4;display:flex;align-items:center;gap:10px;max-width:calc(100% - 32px);padding:8px 16px 8px 8px;border-radius:999px;',
    'background:var(--ok-fonce);color:#fff;font-size:15px;font-weight:700;box-shadow:0 10px 30px -8px rgba(0,0,0,.6);transform:translateX(-50%);animation:bulle .42s cubic-bezier(.2,.9,.3,1.35)}',
    '.bulle b{display:inline-flex;align-items:center;justify-content:center;min-width:40px;height:32px;padding:0 8px;border-radius:999px;background:#fff;color:var(--ok-fonce);font-size:17px;font-weight:var(--lecteur-graisse,800);font-variant-numeric:tabular-nums}',
    '.bulle span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.bulle.neutre{background:#3f4652}.bulle.neutre b{color:#3f4652}',
    '.bulle.sortante{animation:bulle-sort .3s ease-in forwards}',
    '@keyframes bulle{from{opacity:0;transform:translate(-50%,-16px) scale(.85)}}',
    '@keyframes bulle-sort{to{opacity:0;transform:translate(-50%,-12px)}}',
    /* Le plateau du bas : les cartes prises, le lot. */
    '.plateau{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:10px 12px var(--bas);display:flex;align-items:center;gap:10px;',
    'background:color-mix(in srgb,var(--f) 90%,transparent);color:var(--e);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:var(--r) var(--r) 0 0;box-shadow:0 -10px 30px -12px rgba(0,0,0,.5)}',
    '.vignettes{flex:1;min-width:0;display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px}',
    '.vignettes::-webkit-scrollbar{display:none}',
    '.vide{font-size:13.5px;font-weight:600;opacity:.8;align-self:center;line-height:1.25}',
    '.vignette{position:relative;flex:none;width:44px;aspect-ratio:63/88;border-radius:5px;overflow:visible;padding:0;box-shadow:0 0 0 1.5px color-mix(in srgb,var(--e) 30%,transparent)}',
    '.vignette img{width:100%;height:100%;object-fit:cover;border-radius:5px;display:block;background:#0003}',
    '.vignette i{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:var(--ok-fonce);color:#fff;font:800 12px/22px system-ui,sans-serif;font-style:normal;text-align:center}',
    '.vignette.nouvelle{animation:arrive .5s cubic-bezier(.2,.9,.3,1.3)}',
    '@keyframes arrive{from{transform:translateY(-40px) scale(1.4);opacity:0}}',
    '.lot{flex:none;display:flex;align-items:center;gap:8px}',
    '.compte{font-size:13px;font-weight:700;text-align:right;line-height:1.15;font-variant-numeric:tabular-nums}',
    '.compte small{display:block;font-size:12px;font-weight:600;opacity:.8}',
    '.valider{min-height:48px;padding:0 16px;border-radius:calc(var(--r) * .7 + 4px);background:var(--b);color:var(--be);font-weight:var(--lecteur-graisse,800);font-size:15px;display:inline-flex;align-items:center;gap:6px}',
    '.valider svg{width:20px;height:20px}',
    '.valider:disabled{opacity:.45}',
    /* Le rideau : il couvre la caméra, son décor est celui du thème. */
    '.rideau{position:absolute;inset:0;z-index:4;overflow:hidden;background:var(--f);animation:tombe .34s cubic-bezier(.2,.8,.2,1)}',
    '.rideau.leve{animation:leve .26s ease-in forwards;pointer-events:none}',
    '.decor{position:absolute;inset:0;display:block}',
    '@keyframes tombe{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}',
    '@keyframes leve{to{opacity:0;transform:translateY(-4%)}}',
    '.viseur[data-rideau="analyse"] .haut{z-index:5}',
    '.viseur[data-rideau] .serie,.viseur[data-rideau] .lampe,.viseur[data-rideau] .modes{visibility:hidden}',
    '.viseur[data-rideau] .pastille{display:none}',
    /* La carte reconnue s'affiche sur le décor du thème ; le flou coûterait cher sur un fond qui bouge. */
    '.viseur[data-rideau] .confirmation{background:rgba(4,6,10,.72);backdrop-filter:none;-webkit-backdrop-filter:none}',
    '.dit{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    /* La carte reconnue, en grand : confirmer ou annuler. */
    '.confirmation{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;padding:calc(var(--haut) + 56px) 16px calc(var(--bas) + 14px);',
    'background:rgba(4,6,10,.64);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:voile .25s ease-out}',
    '@keyframes voile{from{opacity:0}}',
    '.grande{position:relative;flex:1 1 auto;min-height:0;max-height:56svh;aspect-ratio:63/88;display:flex}',
    '.grande img{width:100%;height:100%;object-fit:contain;border-radius:4.6%/3.3%;box-shadow:0 26px 60px -18px rgba(0,0,0,.85),0 0 0 2px rgba(255,255,255,.12);animation:carte .55s cubic-bezier(.2,.9,.25,1.15);background:#0005}',
    '@keyframes carte{from{opacity:0;transform:perspective(900px) rotateY(-32deg) scale(.72) translateY(40px)}}',
    '.grande b{position:absolute;right:-10px;top:-10px;min-width:54px;height:40px;padding:0 10px;border-radius:999px;background:var(--ok);color:#06210f;font-size:20px;font-weight:var(--lecteur-graisse,900);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px -4px rgba(0,0,0,.6);animation:bulle .5s .15s cubic-bezier(.2,.9,.3,1.5) backwards}',
    '.grande.attente b{background:var(--att);color:#2b1700}',
    '.legende{text-align:center;max-width:34ch}',
    '.legende strong{display:block;font-size:20px;font-weight:var(--lecteur-graisse,800);line-height:1.2}',
    '.legende span{display:block;margin-top:3px;font-size:14px;font-weight:600;opacity:.85}',
    '.legende em{display:block;margin-top:6px;font-style:normal;font-size:14px;font-weight:700;color:var(--att)}',
    /* Standard ou Reverse : seulement si la carte existe en plusieurs tirages. */
    '.tirages{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:460px}',
    '.tirages[hidden]{display:none}',
    '.tirages button{min-height:44px;max-width:100%;padding:6px 18px;border-radius:999px;background:rgba(255,255,255,.12);color:#fff;font-size:15px;font-weight:var(--lecteur-graisse,700);line-height:1.2;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.34)}',
    '.tirages button[aria-checked="true"]{background:#fff;color:#0b0f17;box-shadow:0 0 0 3px var(--a)}',
    '.actions{width:100%;max-width:460px;display:grid;grid-template-columns:1fr 1.35fr;gap:10px;animation:monte .4s .1s cubic-bezier(.2,.9,.3,1.2) backwards}',
    '@keyframes monte{from{opacity:0;transform:translateY(24px)}}',
    '.actions button{min-height:58px;border-radius:calc(var(--r) * .7 + 6px);font-size:17px;font-weight:var(--lecteur-graisse,800);display:inline-flex;align-items:center;justify-content:center;gap:8px}',
    '.actions button svg{width:24px;height:24px}',
    '.non{background:rgba(255,255,255,.14);color:#fff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.3)}',
    '.oui{background:var(--ok-fonce);color:#fff}',
    '.oui.lot-plein{background:var(--b);color:var(--be)}',
    /* Préparation, refus, pause : au milieu. */
    '.centre{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:rgba(4,6,10,.9);color:#fff}',
    '.centre p{margin:0;font-size:16px;line-height:1.45;max-width:30ch}',
    '.centre .valider{min-width:200px;justify-content:center}',
    '.second{min-height:46px;padding:0 18px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;font-weight:700;display:inline-flex;align-items:center;gap:8px}',
    '.second svg{width:20px;height:20px}',
    '.roue{width:38px;height:38px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:var(--a);animation:roue .9s linear infinite}',
    '@keyframes roue{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.coin,.cadre,.balayage,.sortie,.pastille svg,.roue,.bulle,.grande img,.grande b,.actions,.vignette,.confirmation,.rideau{animation:none!important}.rideau.leve{opacity:0}}'
  ].join('');

  function construire(natif) {
    var hote = document.createElement('div');
    hote.className = 'kb-lecteur-hote';
    var ombre = hote.attachShadow({ mode: 'open' });
    ombre.innerHTML = '<style>' + STYLE + '</style>' +
      '<div class="viseur' + (natif ? ' natif' : '') + '" data-etat="prepare" role="dialog" aria-modal="true" aria-label="Lecture des cartes par la caméra">' +
        '<div class="scene">' + (natif ? '' : '<video playsinline muted autoplay disablepictureinpicture></video>') + '</div>' +
        '<div class="cadre" aria-hidden="true"><i class="coin hg"></i><i class="coin hd"></i><i class="coin bg"></i><i class="coin bd"></i>' +
          '<i class="balayage"></i><i class="sortie"></i><span class="jauge"><i></i></span></div>' +
        '<p class="pastille" role="status" aria-live="polite"></p>' +
        '<div class="haut">' +
          '<button type="button" class="rond fermer" aria-label="Fermer la caméra">' + ICONES.fermer + '</button>' +
          '<div class="modes" role="radiogroup" aria-label="Que faire des cartes lues"><button type="button" role="radio" data-mode="ajouter">Ajouter</button><button type="button" role="radio" data-mode="verifier">Vérifier</button></div>' +
          '<span class="scans" hidden></span>' +
          '<button type="button" class="rond lampe" aria-label="Lampe" aria-pressed="false" hidden>' + ICONES.lampe + '</button>' +
        '</div><p class="serie" style="margin:0"></p>' +
        '<div class="plateau">' +
          '<div class="vignettes" aria-label="Cartes prises à la caméra"><span class="vide">Aucune carte prise</span></div>' +
          '<div class="lot"><span class="compte"></span>' +
            '<button type="button" class="valider valider-lot" disabled>' + ICONES.valider + 'Valider</button></div>' +
        '</div>' +
        '<div class="rideau" hidden><div class="decor" aria-hidden="true"></div></div><p class="dit" role="status" aria-live="assertive"></p>' +
        '<div class="confirmation" hidden>' +
          '<div class="grande"><img alt=""><b></b></div>' +
          '<p class="legende"><strong></strong><span></span><em hidden></em></p>' +
          '<div class="tirages" role="radiogroup" aria-label="Tirage" hidden></div>' +
          '<div class="actions">' +
            '<button type="button" class="non">' + ICONES.annuler + '<span>Annuler</span></button>' +
            '<button type="button" class="oui">' + ICONES.valider + '<span>Confirmer</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="centre prepa"><span class="roue" aria-hidden="true"></span><p>Préparation du lecteur…</p></div>' +
        '<div class="centre refus" hidden><p class="refus-txt"></p>' +
          '<button type="button" class="valider reessayer">Réessayer</button>' +
          '<button type="button" class="second clavier">' + ICONES.clavier + 'Revenir au clavier</button></div>' +
        '<div class="centre pause" hidden><p>Caméra en pause, pour la batterie.</p>' +
          '<button type="button" class="valider reprendre">Reprendre</button></div>' +
      '</div>';
    var $ = function (s) { return ombre.querySelector(s); };
    return {
      hote: hote, ombre: ombre, viseur: $('.viseur'), scene: $('.scene'), video: $('video'), cadre: $('.cadre'), pastille: $('.pastille'),
      modes: $('.modes'), clavier: $('.clavier'), serie: $('.serie'), scans: $('.scans'), lampe: $('.lampe'), vignettes: $('.vignettes'), compte: $('.compte'), validerLot: $('.valider-lot'),
      rideau: $('.rideau'), decor: $('.decor'), dit: $('.dit'),
      confirmation: $('.confirmation'), grande: $('.grande'), legende: $('.legende'), tirages: $('.tirages'),
      prepa: $('.prepa'), refus: $('.refus'), refusTxt: $('.refus-txt'), pause: $('.pause'), $: $
    };
  }

  /* Les couleurs, la police et les rayons du thème : il les pose sur son champ de saisie. */
  var VARIABLES = ['--lecteur-accent', '--lecteur-fond', '--lecteur-encre', '--lecteur-rayon', '--lecteur-police', '--lecteur-graisse', '--lecteur-bouton', '--lecteur-bouton-encre'];
  function habiller(hote, champ) {
    var cs = champ ? getComputedStyle(champ) : null;
    VARIABLES.forEach(function (v) {
      var val = cs && cs.getPropertyValue(v).trim();
      if (val) hote.style.setProperty(v, val);
    });
  }

  /* Dans l'APK, la caméra est sous la page : la page se fait transparente, le temps du viseur. */
  function styleDocument() {
    if (document.getElementById('kb-lecteur-style')) return;
    var st = document.createElement('style');
    st.id = 'kb-lecteur-style';
    st.textContent = 'html.kb-scan-natif,html.kb-scan-natif body{background:transparent!important;background-image:none!important}' +
      'html.kb-scan-natif body>*:not(.kb-lecteur-hote){visibility:hidden!important}' +
      'html.kb-scan-natif::before,html.kb-scan-natif::after,html.kb-scan-natif body::before,html.kb-scan-natif body::after{display:none!important}' +
      'html.kb-scan{overflow:hidden!important}';
    document.head.appendChild(st);
  }


  /* ───────── Ce que voit l'utilisateur ───────── */
  /** L'état du viseur : la couleur du cadre, son geste, la pastille. */
  function poser(nom, mot) {
    var e = etat;
    if (!e) return;
    var def = ETATS[nom] || ETATS.cherche, texte = mot || def.mot;
    if (e.etatAffiche === nom && e.motAffiche === texte) return;
    e.etatAffiche = nom;
    e.motAffiche = texte;
    e.ui.viseur.setAttribute('data-etat', nom);
    e.ui.pastille.innerHTML = ICONES[def.icone] + '<span></span>';
    e.ui.pastille.lastChild.textContent = texte;
  }
  /** Un signal qui reste un moment (illisible, plus loin), puis la recherche reprend. */
  function signalerUnMoment(nom, mot) {
    var e = etat;
    poser(nom, mot);
    e.tenuJusqua = Date.now() + RETOUR_MS;
  }
  function signalTenu() { return etat && etat.tenuJusqua && Date.now() < etat.tenuJusqua; }
  function vibrer(motif) { KB.vibrer(motif); }

  /* ───────── Le rideau : les photos sont prises, on peut relâcher ─────────
   * Chaque thème le dessine dans themes/<id>/analyse.js, chargé à l'ouverture du viseur :
   *
   *   window.KBAnalyse = {
   *     style: '…',   // CSS, seul dans son Shadow DOM : aucun style du thème n'y entre, aucun n'en sort
   *     html: '…',    // le décor, avec [data-mot="relachez"] et [data-mot="analyse"], que le lecteur remplit
   *     phase: function (racine, phase) {}   // facultatif : un décor animé par du code
   *   };
   *
   * :host occupe tout l'écran, opaque. Il porte data-phase :
   *   « analyse »  les images se lisent (0,7 s au moins) : le décor montre que ça travaille ;
   *   « trouvee »  la carte arrive en grand par-dessus : en 0,28 s le milieu se vide, plus rien ne tourne ;
   *   « rien »     illisible, ou d'une autre série : le décor dit non, puis la caméra revient.
   * et --lu, de 0 à 1 : la part des images déjà lues. Les variables --lecteur-* du thème y valent.
   * Les mots sont les mêmes dans les sept thèmes : pendant un geste, on ne déchiffre pas. */
  var MOTS_RIDEAU = { relachez: 'C’est bon, relâchez', analyse: 'Analyse de la carte…' };
  var DECOR = {
    style: ':host{display:grid;place-content:center;justify-items:center;gap:26px;background:var(--f);color:var(--e);text-align:center}' +
      '.carte{position:relative;width:min(44vw,190px);aspect-ratio:63/88;border-radius:12px;border:3px solid var(--a);overflow:hidden;transition:opacity .25s,transform .3s}' +
      '.carte i{position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,var(--a));border-bottom:3px solid var(--a);animation:lit 1.1s ease-in-out infinite alternate}' +
      '@keyframes lit{from{transform:translateY(-90%)}}' +
      'p{margin:0}strong{display:block;font-size:24px;font-weight:var(--lecteur-graisse,800)}span{display:block;margin-top:6px;font-size:15px;opacity:.85}' +
      ':host([data-phase="trouvee"]) .carte,:host([data-phase="trouvee"]) p{opacity:0;transform:scale(1.2)}' +
      ':host([data-phase="trouvee"]) i,:host([data-phase="rien"]) i{animation:none}' +
      '@media (prefers-reduced-motion:reduce){.carte i{animation:none}}',
    html: '<div class="carte"><i></i></div><p><strong data-mot="relachez"></strong><span data-mot="analyse"></span></p>'
  };
  var decorTheme = null;
  /** Le décor du thème, une fois pour toutes ; sans fichier, ou s'il est cassé, celui du noyau. */
  function chargerDecor() {
    if (!decorTheme) {
      decorTheme = new Promise(function (ok) {
        if (window.KBAnalyse) { ok(window.KBAnalyse); return; }
        var s = document.createElement('script');
        s.src = 'analyse.js';
        s.onload = s.onerror = function () { ok(window.KBAnalyse || DECOR); };
        document.head.appendChild(s);
      });
    }
    return decorTheme;
  }
  function poserDecor(e, decor) {
    var racine = e.ui.decor.shadowRoot || e.ui.decor.attachShadow({ mode: 'open' });
    e.decor = decor;
    racine.innerHTML = '<style>*{box-sizing:border-box}' + decor.style + '</style>' + decor.html;
    Object.keys(MOTS_RIDEAU).forEach(function (m) {
      [].forEach.call(racine.querySelectorAll('[data-mot="' + m + '"]'), function (x) { x.textContent = MOTS_RIDEAU[m]; });
    });
  }
  function phaseRideau(e, phase) {
    e.ui.viseur.setAttribute('data-rideau', phase);
    e.ui.decor.setAttribute('data-phase', phase);
    if (e.decor && e.decor.phase) { try { e.decor.phase(e.ui.decor.shadowRoot, phase); } catch (x) { signaler('erreur', { erreur: 'décor : ' + x.message }); } }
  }
  /** Les photos sont prises : un déclic, une petite vibration, et le décor du thème cache la caméra. */
  function baisserRideau(e) {
    if (e.rideau) return;
    e.rideau = Date.now();
    e.ui.rideau.classList.remove('leve');
    e.ui.rideau.hidden = false;
    avancerRideau(e, 0);
    phaseRideau(e, 'analyse');
    e.ui.dit.textContent = MOTS_RIDEAU.relachez + '. ' + MOTS_RIDEAU.analyse;
    KB.effet('prise');
    clearTimeout(e.minuteurRideau);
    e.minuteurRideau = setTimeout(function () { signaler('erreur', { erreur: 'aucune réponse du moteur' }); sansReponse(e); }, RIDEAU_MAX);
  }
  function avancerRideau(e, part) { if (e.rideau) e.ui.decor.style.setProperty('--lu', Math.min(1, part).toFixed(2)); }
  /**
   * La lecture est finie. Trouvée : la carte s'affiche sur le décor, qui reste jusqu'à la réponse.
   * Rien : le décor le dit, puis la caméra revient avec sa consigne. Sans rideau, tout de suite.
   */
  function finirRideau(e, trouvee, suite) {
    if (!e.rideau) { suite(); return; }
    clearTimeout(e.minuteurRideau);
    e.minuteurRideau = setTimeout(function () {
      if (etat !== e) return;
      avancerRideau(e, 1);
      phaseRideau(e, trouvee ? 'trouvee' : 'rien');
      e.minuteurRideau = setTimeout(function () {
        if (etat !== e) return;
        if (!trouvee) leverRideau(e);
        suite();
      }, trouvee ? RIDEAU_TROUVEE : RIDEAU_RIEN);
    }, Math.max(0, RIDEAU_MIN - (Date.now() - e.rideau)));
  }
  function leverRideau(e) {
    clearTimeout(e.minuteurRideau);
    if (!e.rideau) return;
    e.rideau = null;
    e.ui.dit.textContent = '';
    e.ui.viseur.removeAttribute('data-rideau');
    e.ui.rideau.classList.add('leve');
    e.minuteurRideau = setTimeout(function () {
      e.ui.rideau.hidden = true;
      // Rien ne tourne derrière la caméra : le décor revient à neuf la prochaine fois.
      if (e.decor) poserDecor(e, e.decor);
    }, 280);
  }

  /** La bulle : « +1 Giratina », en vert ; une nouvelle remplace l'ancienne. */
  function bulle(nombre, texte, neutre) {
    var e = etat;
    var ancienne = e.ui.ombre.querySelector('.bulle');
    if (ancienne) ancienne.remove();
    clearTimeout(e.minuteurBulle);
    var b = document.createElement('div');
    b.className = 'bulle' + (neutre ? ' neutre' : '');
    b.setAttribute('role', 'status');
    b.innerHTML = '<b></b><span></span>';
    b.firstChild.textContent = nombre;
    b.lastChild.textContent = texte;
    e.ui.viseur.appendChild(b);
    e.minuteurBulle = setTimeout(function () {
      b.classList.add('sortante');
      setTimeout(function () { b.remove(); }, 320);
    }, BULLE_MS);
  }

  /** Le plateau : les cartes prises depuis l'ouverture du viseur, la plus récente à gauche. */
  function rendrePlateau(nouvelle) {
    var e = etat, boite = e.ui.vignettes;
    boite.textContent = '';
    if (!e.prises.length) {
      var vide = document.createElement('span');
      vide.className = 'vide';
      vide.textContent = 'Aucune carte prise';
      boite.appendChild(vide);
    }
    e.prises.forEach(function (p) {
      var v = document.createElement('button');
      v.type = 'button';
      v.className = 'vignette' + (nouvelle && p.carte === nouvelle ? ' nouvelle' : '');
      v.setAttribute('aria-label', p.carte.name + ' ' + p.carte.number + ', ' + p.n + ' prise' + (p.n > 1 ? 's' : '') + ' : revoir');
      v.innerHTML = '<img alt=""><i></i>';
      v.firstChild.src = p.carte.image || '';
      v.lastChild.textContent = '×' + p.n;
      v.addEventListener('click', function () { revoir(p.carte); });
      boite.appendChild(v);
    });
    boite.scrollLeft = 0;
    var total = e.prises.reduce(function (t, p) { return t + p.n; }, 0);
    e.ui.compte.innerHTML = '';
    var max = KB.booster.max();
    e.ui.compte.appendChild(document.createTextNode(total + (total > 1 ? ' prises' : ' prise')));
    var s = document.createElement('small');
    s.textContent = 'lot de ' + max + ' au plus';
    e.ui.compte.appendChild(s);
    e.ui.validerLot.disabled = !total;
  }
  function prise(carte) { return etat.prises.find(function (p) { return p.carte === carte; }); }

  /**
   * Une carte reconnue : elle entre aussitôt dans le lot du thème (« +1 »), et s'affiche en
   * grand. Confirmer la garde, Annuler la retire ; la lecture attend la réponse.
   */
  function reconnue(carte, detail) {
    var e = etat;
    var r = KB.lecteur.rappels();
    if (!r || !r.ajouter) { bulle('!', 'Ajout impossible sur cet écran', true); return; }
    e.attente = { carte: carte, detail: detail || {} };
    poser('lue');
    vibrer(30);
    if (r.ajouter(carte) === 'plein') {
      e.attente.plein = true;
      montrerConfirmation(carte, null);
      signaler('plein', { carte: carte.id, numero: carte.number });
      return;
    }
    var p = prise(carte);
    if (p) { p.n++; e.prises = [p].concat(e.prises.filter(function (x) { return x !== p; })); }
    else { p = { carte: carte, n: 1 }; e.prises.unshift(p); }
    bulle('+' + p.n, carte.name);
    rendrePlateau(carte);
    montrerConfirmation(carte, p.n);
    signaler('ajout', Object.assign({ carte: carte.id, numero: carte.number, nom: carte.name, n: p.n }, detail || {}));
  }

  function montrerConfirmation(carte, n, revue) {
    var e = etat, ui = e.ui, plein = n === null;
    ui.grande.querySelector('img').src = carte.image || '';
    ui.grande.querySelector('img').alt = carte.name;
    ui.grande.classList.toggle('attente', plein);
    ui.grande.querySelector('b').textContent = plein ? '…' : (revue ? '×' : '+') + n;
    ui.legende.querySelector('strong').textContent = carte.name;
    ui.legende.querySelector('span').textContent = [carte.number, carte.rarity].filter(Boolean).join(' · ');
    var em = ui.legende.querySelector('em');
    em.hidden = !plein;
    em.textContent = plein ? 'Lot plein : validez-le pour ajouter cette carte.' : '';
    montrerTirages(plein ? null : carte);
    var oui = ui.$('.oui'), non = ui.$('.non');
    oui.classList.toggle('lot-plein', plein);
    oui.lastChild.textContent = plein ? 'Valider le lot' : revue ? 'Garder' : 'Confirmer';
    non.lastChild.textContent = revue ? 'En retirer 1' : 'Annuler';
    e.revue = revue ? carte : null;
    ui.confirmation.hidden = false;
    // Reprendre l'animation d'entrée à chaque carte.
    ui.confirmation.style.animation = 'none';
    void ui.confirmation.offsetWidth;
    ui.confirmation.style.animation = '';
    ui.grande.querySelector('img').style.animation = 'none';
    void ui.grande.offsetWidth;
    ui.grande.querySelector('img').style.animation = '';
    pauseLecture(e);
    setTimeout(function () { if (etat === e && !ui.confirmation.hidden) oui.focus({ preventScroll: true }); }, 60);
  }
  /** Les tirages de la carte, le sien choisi : un toucher le change, sans rien confirmer. */
  function montrerTirages(carte) {
    var boite = etat.ui.tirages, versions = (carte && carte.versions) || [];
    var ligne = versions.length > 1 ? KB.lot.ligne(carte) : null;
    boite.hidden = !ligne;
    boite.textContent = '';
    if (!ligne) return;
    versions.forEach(function (v) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(KB.lot.dernier(ligne) === v));
      b.textContent = v;
      b.addEventListener('click', function () {
        KB.lot.dernier(ligne, v);
        [].forEach.call(boite.children, function (x) { x.setAttribute('aria-checked', String(x === b)); });
        vibrer(12);
        signaler('tirage', { carte: carte.id, tirage: v });
      });
      boite.appendChild(b);
    });
  }
  function fermerConfirmation() {
    var e = etat;
    e.ui.confirmation.hidden = true;
    e.revue = null;
  }

  /** Revoir une carte prise (plateau) : la garder, ou en retirer une. */
  function revoir(carte) {
    var e = etat;
    if (!e || !e.ui.confirmation.hidden) return;
    var p = prise(carte);
    if (!p) return;
    e.attente = null;
    montrerConfirmation(carte, p.n, true);
  }

  function retirerUne(carte) {
    var e = etat, r = KB.lecteur.rappels();
    if (r && r.retirer) r.retirer(carte);
    var p = prise(carte);
    if (p) {
      p.n--;
      if (p.n <= 0) e.prises = e.prises.filter(function (x) { return x !== p; });
    }
    bulle('−1', carte.name + ' retirée', true);
    rendrePlateau(null);
    signaler('annule', { carte: carte.id, numero: carte.number });
  }

  function repondre(oui) {
    var e = etat;
    if (!e || e.ui.confirmation.hidden) return false;
    var revue = e.revue, attente = e.attente;
    if (revue) {
      fermerConfirmation();
      if (!oui) retirerUne(revue);
      reprendreLecture(e, null);
      return true;
    }
    if (attente && attente.plein) {
      if (!oui) {
        fermerConfirmation();
        e.attente = null;
        reprendreLecture(e, attente.carte);
        return true;
      }
      // Valider le lot, puis y mettre la carte qui attendait.
      var r = KB.lecteur.rappels();
      Promise.resolve(r && r.valider ? r.valider() : null).then(function () {
        if (etat !== e) return;
        e.prises = [];
        fermerConfirmation();
        signaler('valide');
        reconnue(attente.carte, attente.detail);
      });
      return true;
    }
    fermerConfirmation();
    e.attente = null;
    if (!attente) { reprendreLecture(e, null); return true; }
    if (oui) compterScan(attente.carte);
    else retirerUne(attente.carte);
    reprendreLecture(e, attente.carte);
    return true;
  }

  /* ───────── Les scans du jour ─────────
     Une carte confirmée compte pour un scan. Le compte se fait après coup, sans faire attendre :
     la carte est déjà dans le lot. À zéro, le viseur se referme ; le clavier reste libre. */
  function compterScan(carte) {
    var e = etat;
    KB.requete('/economy/scans', { methode: 'POST', corps: { scanId: KB.nouvelleOperation() } }).then(function (s) {
      suivreScans(e, s);
    }, function (err) {
      if (err.code === 'limite-scans') finDesScans(e, err.message);
      // Sans réseau ou face à un serveur plus ancien, on ne retient pas le collectionneur.
    });
    signaler('confirme', { carte: carte.id, numero: carte.number });
  }
  function suivreScans(e, s) {
    if (etat !== e || !s || s.limit === null || s.limit === undefined) return;
    e.ui.scans.hidden = false;
    e.ui.scans.textContent = s.remaining + (s.remaining > 1 ? ' scans' : ' scan');
    e.ui.scans.setAttribute('aria-label', 'Encore ' + s.remaining + ' cartes à scanner aujourd’hui');
    if (s.remaining <= 0) finDesScans(e, 'Vos scans du jour sont utilisés. La saisie au clavier reste libre.');
  }
  function finDesScans(e, message) {
    // Vérifier n'ajoute rien : c'est libre, même quand les scans du jour sont utilisés.
    if (etat !== e || verifie(e)) return;
    // Une carte affichée en grand attend une réponse : elle n'est pas encore comptée, on la retire.
    var attente = e.attente;
    if (attente && !attente.plein && !e.ui.confirmation.hidden) retirerUne(attente.carte);
    fermerConfirmation();
    e.attente = null;
    signaler('limite');
    fermer(true);
    KB.toast(message);
  }

  function validerLot() {
    var e = etat, r = KB.lecteur.rappels();
    if (!r || !r.valider || !e.prises.length) return;
    var n = e.prises.reduce(function (t, p) { return t + p.n; }, 0);
    Promise.resolve(r.valider()).then(function () {
      if (etat !== e) return;
      e.prises = [];
      rendrePlateau(null);
      bulle('✓', 'Lot validé : ' + n + (n > 1 ? ' cartes' : ' carte'));
      signaler('valide');
    });
  }

  /** Une carte d'une autre série : on dit laquelle, sans rien ajouter. */
  function autreSerie(identifiant) {
    var e = etat;
    signalerUnMoment('autre');
    signaler('autre', { identifiant: identifiant });
    var deja = e.connues[identifiant];
    var p = deja ? Promise.resolve(deja) : KB.requete('/cards/identify?id=' + encodeURIComponent(identifiant)).then(function (r) {
      e.connues[identifiant] = r; return r;
    }, function () { return null; });
    p.then(function (r) {
      if (etat !== e) return;
      bulle('↪', r && r.series ? r.card.name + ' est dans « ' + r.series.name + ' »' : identifiant + ' : dans aucune de vos séries', true);
    });
  }


  /* ───────── Le moteur natif : veille, rafale, décision ───────── */
  /** Le cadre de la carte, en fractions de la page (la caméra native la remplit). */
  function cadreFractions(e) {
    var r = e.ui.cadre.getBoundingClientRect(), W = window.innerWidth || 1, H = window.innerHeight || 1;
    return { x: r.left / W, y: r.top / H, w: r.width / W, h: r.height / H };
  }

  function demarrerNatif(e) {
    var P = plugin();
    document.documentElement.classList.add('kb-scan-natif');
    e.ecoutes = ['veille', 'prise', 'lecture', 'fin', 'erreur'].map(function (nom) {
      return P.addListener(nom, function (d) { if (etat === e) surNatif(e, nom, d || {}); });
    });
    return P.ouvrir({ cadre: cadreFractions(e) }).then(function (r) {
      e.lampeDispo = !!(r && r.lampe);
      e.resolution = r && r.largeur ? [r.largeur, r.hauteur] : null;
      e.phase = 'veille';
    });
  }
  function arreterNatif(e) {
    var P = plugin();
    (e.ecoutes || []).forEach(function (h) { Promise.resolve(h).then(function (x) { if (x && x.remove) x.remove(); }); });
    e.ecoutes = [];
    document.documentElement.classList.remove('kb-scan-natif');
    if (P) P.fermer().catch(function () {});
  }
  function natifMode(e, mode) {
    var P = plugin();
    if (P) P.regler({ mode: mode, cadre: cadreFractions(e) }).catch(function () {});
  }

  function surNatif(e, type, d) {
    if (type === 'erreur') { e.mesures.erreur = d.erreur; signaler('erreur', d); return; }
    if (type === 'veille') { veilleNatif(e, d); return; }
    if (d.rafale !== e.rafale) return;
    if (type === 'prise') {
      // Les images sont prises : l'utilisateur peut relâcher, la lecture continue sans lui.
      // Reconnue avant la fin de la rafale : la carte s'affiche déjà, sans rideau.
      if (e.phase !== 'rafale') return;
      e.mesures.prise = d.ms;
      poser('analyse');
      if (verifie(e)) { vibrer(12); return; }
      baisserRideau(e);
      avancerRideau(e, e.lectures.length / RAFALE_N);
      signaler('prise', { ms: d.ms, n: d.n });
    } else if (type === 'lecture') {
      if (e.phase !== 'rafale') return;
      e.lectures.push(d);
      avancerRideau(e, e.lectures.length / RAFALE_N);
      e.mesures.lecture = d.ms;
      e.mesures.nettete = d.nettete;
      var id = designer(e, e.lectures, false);
      signaler('lecture', Object.assign({
        texte: (d.lignes || []).map(function (l) { return l.t; }).join('\n'), ms: d.ms, nettete: d.nettete, index: d.index, moteur: 'mlkit',
        decision: id && (id.carte ? id.carte.number : id.autre), mode: id && id.mode
      }, verifie(e) ? {} : {
        exactes: lireImage(d, e.savoir).lu.exactes.map(function (c) { return c.number; }),
        noms: Array.from(lireImage(d, e.savoir).noms.values()).map(function (c) { return c.number; })
      }));
      if (id && id.sure) {
        plugin().stop().catch(function () {});
        conclure(e, id);
      }
    } else if (type === 'fin') {
      if (e.phase !== 'rafale') return;
      conclure(e, designer(e, e.lectures, true));
    }
  }

  function nettetes(e) { return e.lectures.map(function (d) { return d.nettete || 0; }).sort(function (a, b) { return a - b; }); }
  function lignesLues(e) { return Math.max.apply(null, e.lectures.map(function (d) { return (d.lignes || []).length; }).concat([0])); }
  /** Une rafale finie (ou arrêtée tôt) : la carte, ou un signal, et la veille reprend. */
  function conclure(e, id) {
    e.phase = 'conclusion';
    e.presents = 0;
    if (verifie(e)) { conclureVerification(e, id); return; }
    var nets = nettetes(e), lignes = lignesLues(e);
    signaler('rafale', { decision: id && (id.carte ? id.carte.number : id.autre), mode: id && id.mode, lues: e.lectures.length, nettete: nets[nets.length - 1] || 0, lignes: lignes });
    finirRideau(e, !!(id && id.carte), function () {
      e.phase = 'veille';
      if (id && id.carte) {
        e.motsDepart = e.motsVeille;
        reconnue(id.carte, { mode: id.mode, moteur: 'mlkit' });
        return;
      }
      natifMode(e, 'veille');
      if (id && id.autre) { e.attenteDepart = id.autre; e.motsDepart = e.motsVeille; autreSerie(id.autre); return; }
      direRate(nets, lignes);
    });
  }
  function direRate(nets, lignes) {
    if (nets.length && nets[nets.length - 1] < SEUIL_FLOU_NATIF) { signalerUnMoment('floue'); vibrer([20, 60, 20]); return; }
    // Du texte, mais ni numéro ni nom : on le dit, et on recommence seul.
    if (lignes >= PRESENCE_LIGNES) { signalerUnMoment('illisible'); vibrer([20, 60, 20]); return; }
    poser('cherche');
  }
  /** Le moteur ne répond plus (ou, dans un navigateur, les clichés n'ont rien donné) : on recommence. */
  function sansReponse(e) {
    if (e.natif) { plugin().stop().catch(function () {}); conclure(e, null); return; }
    e.cliches = null;
    finirRideau(e, false, function () { signalerUnMoment('illisible'); vibrer([20, 60, 20]); });
  }

  /** La veille : y a-t-il une carte dans le cadre ? Si oui, deux fois de suite, la rafale. */
  function veilleNatif(e, d) {
    if (e.phase !== 'veille' || e.enPause || !e.ui.confirmation.hidden) return;
    e.mesures.veille = d.ms;
    var lignes = (d.lignes || []).filter(function (l) { return String(l.t || '').replace(/\s/g, '').length >= 2; });
    var presente = lignes.length >= PRESENCE_LIGNES;
    var mots = motsDe(lignes);
    if (presente) e.derniereVue = Date.now();
    // Après une carte : on attend qu'elle parte, ou qu'une autre la remplace. Deux cartes d'une
    // série partagent beaucoup de mots (Faiblesse, Retraite, Illus.) : le nom ou le numéro lus
    // en veille le disent mieux, quand ils sont lisibles.
    if (e.attenteDepart) {
      var vue = presente ? designer(e, [{ lignes: lignes }], true) : null;
      var autreCarte = vue && !vue.plusieurs && (vue.carte ? String(vue.carte.id) : vue.autre) !== String(e.attenteDepart);
      if (!presente) e.absences = (e.absences || 0) + 1;
      else if (autreCarte || (e.motsDepart && e.motsDepart.size >= 3 && communs(mots, e.motsDepart) < DIFFERENTE_MOTS)) e.absences = 2;
      else e.absences = 0;
      if (e.absences >= 2) { e.attenteDepart = null; e.absences = 0; }
      else {
        if (!signalTenu()) poser(verifie(e) ? e.ton : 'suivante');
        return;
      }
    }
    if (signalTenu()) return;
    if (!presente) {
      e.presents = 0;
      poser('cherche');
      return;
    }
    e.motsVeille = mots;
    e.presents++;
    if (e.presents < PRESENCE_TOURS) { poser('vise'); return; }
    lancerRafale(e);
  }
  function lancerRafale(e) {
    var P = plugin();
    e.phase = 'rafale';
    e.lectures = [];
    poser('vise');
    // La jauge : la mise au point (≤ 0,6 s) puis la rafale.
    e.ui.viseur.style.setProperty('--duree', (RAFALE_MS + 450) + 'ms');
    var jauge = e.ui.cadre.querySelector('.jauge i');
    jauge.style.animation = 'none';
    void jauge.offsetWidth;
    jauge.style.animation = '';
    P.rafale({ n: RAFALE_N, duree: RAFALE_MS, cadre: cadreFractions(e) }).then(function (r) {
      if (etat !== e) return;
      e.rafale = r && r.rafale;
    }, function () {
      if (etat !== e) return;
      e.phase = 'veille';
      natifMode(e, 'veille');
    });
  }

  function natifPause(e) { natifMode(e, 'arret'); }
  function natifReprendre(e, carte) {
    e.phase = 'veille';
    e.presents = 0;
    e.tenuJusqua = 0;
    if (carte) { e.attenteDepart = carte.id; e.absences = 0; }
    natifMode(e, 'veille');
    poser(carte ? 'suivante' : 'cherche');
  }


  /* ───────── Le moteur du navigateur : getUserMedia et Tesseract ───────── */
  function erreurCamera(err) {
    if (err && err.name === 'NonSecurise') {
      return 'La caméra n’est disponible que dans l’application Android, ou sur une adresse sécurisée (HTTPS). Ici, tapez le numéro de la carte.';
    }
    if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
      return KB.natif
        ? 'Kibôtos n’a pas accès à la caméra. Autorisez-la dans les réglages d’Android (Applications, Kibôtos, Autorisations), puis réessayez.'
        : 'Le navigateur refuse l’accès à la caméra. Autorisez-la pour cette page, puis réessayez.';
    }
    if (err && err.name === 'NotFoundError') return 'Aucune caméra n’a été trouvée sur cet appareil.';
    if (err && err.name === 'NotReadableError') return 'La caméra est déjà utilisée par une autre application.';
    return 'La caméra n’a pas pu démarrer' + (err && err.message ? ' : ' + err.message : '.');
  }

  function demarrerCamera(e) {
    var ui = e.ui;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ name: 'NonSecurise' });
    // 3 840 × 2 160 quand la caméra le donne : le numéro de la carte n'a que 1,2 mm de haut.
    // Ne pas y ajouter « zoom: true » : sur Android, il fait préférer la caméra avant.
    var video = function (choix) { return Object.assign({ width: { ideal: 3840 }, height: { ideal: 2160 } }, choix); };
    var demander = function (v) { return navigator.mediaDevices.getUserMedia({ audio: false, video: v }); };
    var parDefaut = function () {
      return demander(video({ facingMode: { exact: 'environment' } })).catch(function (err) {
        if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) return demander(video({ facingMode: { ideal: 'environment' } }));
        throw err;
      });
    };
    var retenue = lireRetenu(CLE_CAMERA);
    var ouverture = retenue
      ? demander(video({ deviceId: { exact: retenue } })).catch(function (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) throw err;
        return parDefaut();
      })
      : parDefaut();
    return ouverture.then(function (flux) {
      return cameraQuiFaitLePoint(flux, function (id) { return demander(video({ deviceId: { exact: id } })); });
    }).then(function (flux) {
      if (etat !== e) { arreterFlux(flux); return; }
      e.flux = flux;
      var piste = flux.getVideoTracks()[0];
      var reglages = piste && piste.getSettings ? piste.getSettings() : {};
      if (reglages.deviceId && miseAuPoint(piste)) retenir(CLE_CAMERA, reglages.deviceId);
      e.piste = piste;
      var cap = piste && piste.getCapabilities ? piste.getCapabilities() : {};
      if (cap.focusMode && cap.focusMode.indexOf('continuous') >= 0) piste.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
      e.lampeDispo = !!cap.torch;
      ui.video.srcObject = flux;
      return ui.video.play().then(function () { signaler('camera', { largeur: ui.video.videoWidth, hauteur: ui.video.videoHeight }); }, function () {});
    });
  }

  function arreterFlux(flux) { flux.getTracks().forEach(function (p) { p.stop(); }); }
  /** Vrai si la caméra fait la mise au point ; sans getCapabilities (Firefox), on n'en sait rien : vrai. */
  function miseAuPoint(piste) {
    var cap = piste && piste.getCapabilities ? piste.getCapabilities() : null;
    if (!cap || !cap.focusMode) return true;
    return cap.focusMode.indexOf('continuous') >= 0 || cap.focusMode.indexOf('single-shot') >= 0;
  }
  function numeroCamera(label) { var m = /(\d+)/.exec(label || ''); return m ? Number(m[1]) : 99; }
  /**
   * Pour « environment », le WebView d'Android ouvre une caméra arrière qui n'est pas toujours
   * la principale : sur le Galaxy de l'essai (20 décembre 2026), « camera 2 », sans mise au
   * point ; la référence y restait floue à toute distance. On cherche donc une caméra arrière
   * qui fait la mise au point, la principale d'abord ; à défaut, on revient à la première.
   * Le choix est retenu (CLE_CAMERA) : la recherche ne se fait qu'une fois.
   */
  function cameraQuiFaitLePoint(flux, ouvrir) {
    var piste = flux.getVideoTracks()[0];
    if (miseAuPoint(piste) || !navigator.mediaDevices.enumerateDevices) return Promise.resolve(flux);
    var premiere = piste.getSettings ? piste.getSettings().deviceId : null;
    return navigator.mediaDevices.enumerateDevices().then(function (liste) {
      var autres = liste.filter(function (d) {
        return d.kind === 'videoinput' && d.deviceId && d.deviceId !== premiere && /back|rear|arri[eè]re|environment/i.test(d.label);
      }).sort(function (a, b) { return numeroCamera(a.label) - numeroCamera(b.label); });
      if (!autres.length || !premiere) return flux;
      // Android n'ouvre pas deux caméras arrière à la fois.
      arreterFlux(flux);
      var essayer = function (k) {
        if (k >= autres.length) return ouvrir(premiere);
        return ouvrir(autres[k].deviceId).then(function (f) {
          if (miseAuPoint(f.getVideoTracks()[0])) return f;
          arreterFlux(f);
          return essayer(k + 1);
        }, function () { return essayer(k + 1); });
      };
      return essayer(0);
    }, function () { return flux; });
  }

  function arreterCamera(e) {
    clearTimeout(e.minuteur);
    clearTimeout(e.veille);
    e.veille = null;
    if (e.flux) arreterFlux(e.flux);
    e.flux = null; e.piste = null;
    if (e.ui.video) e.ui.video.srcObject = null;
  }

  /** L'illustration de la carte, vue par la caméra : pour confirmer, et voir qu'elle change. */
  function empreinte(e) {
    var v = e.ui.video, cadre = sousElement(v, e.ui.cadre);
    return { cadre: cadre, sig: signature(v, cadre.x + ZONE.x * cadre.w, cadre.y + ZONE.y * cadre.h, ZONE.w * cadre.w, ZONE.h * cadre.h, e.toileEmpreinte) };
  }

  /* La veille recopie une part de l'image 4K : 200 à 800 ms sur le téléphone de l'essai
     (20 décembre), quand elle revenait toutes les 150 ms. Elle occupait alors tout le fil
     principal, et une lecture durait 7 s au lieu d'une. Elle se cale donc sur son propre
     coût : jamais plus d'un cinquième du temps. */
  function veille(e) {
    if (etat !== e || e.veille === null) return;
    var t = performance.now();
    veiller(e);
    if (etat !== e || e.veille === null) return;
    e.veille = setTimeout(function () { veille(e); }, Math.max(VEILLE_MS, (performance.now() - t) * 4));
  }
  /** La carte ajoutée est-elle partie ? Seulement quand on attend qu'elle parte. */
  function veiller(e) {
    if (e.enPause || !e.moteur || !e.bloque || !e.reference) return;
    var v = e.ui.video;
    if (v.readyState < 2 || !v.videoWidth) return;
    var t = performance.now();
    var sig = empreinte(e).sig;
    e.mesures.veille = Math.round(performance.now() - t);
    e.ecarts = correlation(sig, e.reference) < DIFFERENTE ? e.ecarts + 1 : 0;
    if (e.ecarts >= 2) {
      e.bloque = null; e.reference = null; e.votes = [];
      if (!signalTenu()) poser('cherche');
    }
  }

  function boucle(e, jeton) {
    if (etat !== e || e.enPause || jeton !== e.jeton) return;
    var suite = function (ms) { e.minuteur = setTimeout(function () { boucle(e, jeton); }, ms); };
    var v = e.ui.video;
    if (e.occupe || e.enCliches || v.readyState < 2 || !v.videoWidth) { suite(120); return; }
    if (Date.now() - e.derniereLecture > PAUSE_MS) { mettreEnPause(); return; }
    // Le rideau finit de tomber ou de se lever : rien à lire.
    if (e.rideau && !e.cliches) { suite(120); return; }

    // Derrière le rideau, on lit les clichés ; sinon, ce que voit la caméra, quatre façons à tour
    // de rôle : clair sur sombre ou l'inverse, et deux bandes (la carte n'est jamais posée au
    // millimètre dans le cadre).
    var c;
    if (e.cliches) {
      if (!e.cliches.length) { sansReponse(e); suite(120); return; }
      c = e.cliches.shift();
    } else {
      var tour = e.tour++;
      c = cliche(e, tour % 2 === 1, (tour >> 1) % BANDES.length, e.toileBande);
    }
    e.mesures.capture = c.mesure.capture;
    e.mesures.nettete = c.mesure.nettete;
    e.occupe = true;
    var debut = Date.now();
    e.moteur.recognize(c.toile).then(function (r) {
      if (etat !== e) return;
      e.occupe = false;
      e.mesures.lecture = Date.now() - debut;
      if (e.enPause || jeton !== e.jeton) return;
      if (e.cliches) avancerRideau(e, 1 - e.cliches.length / CLICHES_N);
      traiter(e, r.data.text, c.emp, Date.now() - debut, c, c.mesure);
      suite(40);
    }, function () {
      if (etat !== e) return;
      e.occupe = false;
      suite(400);
    });
  }

  /** Une image de la caméra, prête à lire : la bande de la référence, et l'empreinte de l'illustration. */
  function cliche(e, inverser, variante, toile) {
    var debut = performance.now(), vue = empreinte(e), cadre = vue.cadre, zone = BANDES[variante];
    bande(e.ui.video, {
      x: cadre.x + zone.x0 * cadre.w, y: cadre.y + zone.y0 * cadre.h,
      w: (zone.x1 - zone.x0) * cadre.w, h: (zone.y1 - zone.y0) * cadre.h
    }, toile, inverser, { min: HAUTEUR_BANDE_MIN, max: HAUTEUR_BANDE_MAX });
    return {
      toile: toile, emp: vue.sig, inverser: inverser, variante: variante,
      mesure: { capture: Math.round(performance.now() - debut), nettete: toile.nettete }
    };
  }
  /**
   * Une première lecture a donné une carte : encore trois images, puis le rideau. La lecture qui
   * a réussi montre la bonne façon de lire (sens et bande) : on la garde, et on tente l'inverse
   * entre les deux. Ces images suffisent à confirmer ; l'utilisateur n'a plus à tenir la carte.
   */
  function prendreCliches(e, passe) {
    var pris = [];
    e.enCliches = true;
    poser('vise');
    (function suivant() {
      if (etat !== e || e.enPause || !e.enCliches) { e.enCliches = false; return; }
      pris.push(cliche(e, pris.length === 1 ? !passe.inverser : passe.inverser, passe.variante, document.createElement('canvas')));
      if (pris.length < CLICHES_N) { setTimeout(suivant, CLICHES_MS); return; }
      e.enCliches = false;
      e.cliches = pris;
      poser('analyse');
      baisserRideau(e);
      signaler('prise', { n: pris.length });
    })();
  }

  /** 2 décisions sur les 3 dernières ; le texte seul, sans image pour confirmer, 3 sur 3. */
  function majoritaire(votes) {
    var compte = {};
    for (var i = 0; i < votes.length; i++) {
      var v = votes[i];
      if (!v) continue;
      compte[v] = (compte[v] || 0) + 1;
      if (compte[v] >= (v.charAt(0) === 't' ? 3 : 2)) return v;
    }
    return null;
  }

  function traiter(e, brut, emp, duree, passe, mesure) {
    if (verifie(e)) { traiterVerification(e, brut, emp, duree, mesure); return; }
    var lu = analyser(brut, e.savoir);
    var choix = lu.autre ? null : decider(lu, emp, e);
    var vote = lu.autre ? 'a:' + lu.autre : !choix ? null : (choix.mode === 'texte' ? 't:' : 'c:') + choix.carte.id;
    e.votes.push(vote);
    while (e.votes.length > VOTES) e.votes.shift();
    e.exactesVues.push(lu.exactes.length === 1 ? String(lu.exactes[0].id) : null);
    while (e.exactesVues.length > 4) e.exactesVues.shift();
    var arrondi = function (x) { return typeof x === 'number' ? Math.round(x * 1000) / 1000 : null; };
    signaler('lecture', {
      texte: brut, vote: vote, ms: duree, passe: (passe.inverser ? 'i' : 'n') + passe.variante, moteur: 'tesseract',
      capture: mesure && mesure.capture, nettete: mesure && mesure.nettete,
      candidats: lu.candidats.map(function (x) { return x.carte.number; }), exactes: lu.exactes.map(function (c) { return c.number; }),
      mode: choix && choix.mode, score: choix && arrondi(choix.s), marge: choix && arrondi(choix.marge)
    });
    var presente = compterVue(e, vote || lu.brut || lu.candidats.length, mesure);

    var stable = majoritaire(e.votes);
    var carte = null, mode = null;
    if (stable && stable.indexOf('a:') === 0) {
      if (stable !== e.bloque) {
        e.bloque = stable; e.reference = emp; e.ecarts = 0; e.votes = [];
        e.cliches = null;
        finirRideau(e, false, function () { autreSerie(stable.slice(2)); });
      }
      return;
    }
    if (stable) { carte = e.savoir.parId.get(stable.slice(2)); mode = choix && choix.mode; }
    if (!carte) {
      // Le numéro lu exactement deux fois, sans que l'image confirme (reflets d'une holographique) :
      // l'utilisateur confirme de toute façon.
      var id = e.exactesVues[e.exactesVues.length - 1];
      if (id && e.exactesVues.filter(function (x) { return x === id; }).length >= 2) { carte = e.savoir.parId.get(id); mode = 'texte'; }
    }
    if (carte && !(e.bloque && e.bloque.slice(2) === String(carte.id))) {
      e.votes = []; e.exactesVues = [];
      e.reference = emp;
      e.cliches = null;
      finirRideau(e, true, function () { reconnue(carte, { mode: mode, moteur: 'tesseract' }); });
      return;
    }
    if (e.rideau) return;
    if (!e.bloque && (vote || lu.exactes.length === 1)) { prendreCliches(e, passe); return; }
    direVue(e, presente);
  }
  /** Une carte dans le cadre : de quoi lire (contraste), ou quelque chose de lu. */
  function compterVue(e, vu, mesure) {
    if (vu) e.derniereLecture = Date.now();
    var presente = vu || (mesure && mesure.nettete !== null);
    e.depuisPresente = presente ? (e.depuisPresente || Date.now()) : 0;
    var floue = mesure && mesure.nettete !== null && mesure.nettete < SEUIL_FLOU;
    e.flous = !vu && floue ? (e.flous || 0) + 1 : 0;
    return presente;
  }
  function direVue(e, presente) {
    if (signalTenu()) return;
    if (e.bloque) { poser(verifie(e) ? e.ton : 'suivante'); return; }
    if (e.flous >= 3) { signalerUnMoment('floue'); e.flous = 0; return; }
    if (e.depuisPresente && Date.now() - e.depuisPresente > ILLISIBLE_MS) { signalerUnMoment('illisible'); e.depuisPresente = Date.now(); return; }
    poser(presente ? 'analyse' : 'cherche');
  }

  function webPause(e) { e.enConfirmation = true; }
  function webReprendre(e, carte) {
    e.enConfirmation = false;
    e.cliches = null;
    e.tenuJusqua = 0;
    e.votes = []; e.exactesVues = [];
    e.derniereLecture = Date.now();
    if (carte) {
      // Elle reste bloquée tant qu'elle est devant l'objectif : sinon elle reviendrait aussitôt.
      e.bloque = 'c:' + carte.id; e.ecarts = 0;
      if (!e.reference) e.reference = empreinte(e).sig;
      poser('suivante');
    } else poser('cherche');
  }


  /* ───────── Vérifier : la même caméra, sans rien ajouter (kb/verifier/) ─────────
     Pas de rideau, pas de question, pas de scan compté : la réponse s'affiche sous le viseur, qui
     cherche déjà la carte suivante. Toutes les séries du compte, pas seulement celle affichée. */
  function verifie(e) { return e.mode === 'verifier'; }
  function designer(e, lectures, final) {
    if (!verifie(e)) return identifier(lectures, e.savoir, final);
    return e.recon ? e.recon.identifier(lectures, final) : null;
  }
  /** « Ajouter » écrit dans le lot de l'écran d'ajout : ailleurs, il faut d'abord y aller. */
  function surAjout() { return !!KB.lecteur.rappels() && !!document.querySelector('[data-kb-champ]'); }

  function poserMode(e, mode) {
    e.mode = mode;
    e.ui.viseur.setAttribute('data-mode', mode);
    [].forEach.call(e.ui.modes.children, function (b) { b.setAttribute('aria-checked', String(b.dataset.mode === mode)); });
    e.ui.serie.textContent = mode === 'verifier' ? 'Toutes vos séries' : [e.savoir.serie.name, e.savoir.serie.code, e.savoir.langue].filter(Boolean).join(' · ');
    e.ui.clavier.lastChild.textContent = mode === 'verifier' ? 'Chercher au clavier' : 'Revenir au clavier';
    if (mode === 'verifier') preparerVerification(e);
    else KB.requete('/economy/scans').then(function (s) { suivreScans(e, s); }, function () { /* serveur d'avant la 2.5.0 : sans limite */ });
  }
  function changerMode(mode) {
    var e = etat;
    if (!e || e.mode === mode) return;
    if (mode === 'ajouter' && !surAjout()) { fermer(false); KB.lecteur.ajouter(); return; }
    if (e.natif && e.phase === 'rafale') plugin().stop().catch(function () {});
    Object.assign(e, { votes: [], exactesVues: [], lectures: [], bloque: null, reference: null, ecarts: 0, attenteDepart: null, absences: 0, presents: 0, tenuJusqua: 0, cliches: null });
    poserMode(e, mode);
    vibrer(12);
    if (e.enPause || !e.ui.prepa.hidden || !e.ui.refus.hidden) return;
    poser('cherche');
    if (e.natif) { e.phase = 'veille'; natifMode(e, 'veille'); } else if (mode === 'ajouter' && !e.deckPret) precharger(e);
  }

  function preparerVerification(e) {
    if (e.verif) { e.verif.attendre(); return; }
    var rate = 'La vérification n’a pas pu se charger';
    Promise.all([KB.partie('carnet/monde', rate), KB.partie('verifier/reconnaitre', rate), KB.partie('verifier/verifier', rate)]).then(function () {
      if (etat !== e) return;
      e.verif = window.KBVerifier(e.ui, {
        choisie: function (c) { repondreVerification(e, c); },
        ouvrirCarnet: function () { fermer(false); KB.carnet.ouvrir({ onglet: 'tout', recherche: true }); },
        echanger: function (c) { fermer(false); KB.carnet.echanger(c, KB.lecteur.verifier); }
      });
      e.verif.attendre();
      function connaitre(monde) { e.monde = monde; e.recon = window.KBReconnaitre(monde); }
      return window.KBMonde.charger({
        provisoire: function (monde) { if (etat === e) { connaitre(monde); e.verif.dire('Mise à jour de vos cartes…'); } },
        avance: function (part) { if (etat === e) e.verif.dire('Chargement de vos cartes, ' + Math.round(part * 100) + ' %'); }
      }).then(function (monde) {
        if (etat !== e) return;
        connaitre(monde);
        var n = KB.nb(monde.cartes().length) + ' cartes de ' + monde.series.length + (monde.series.length > 1 ? ' séries' : ' série');
        e.verif.dire(monde.horsLigne ? 'Hors ligne : votre collection du ' + new Date(monde.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : n);
        signaler('carnet', { cartes: monde.cartes().length, series: monde.series.length, horsLigne: monde.horsLigne });
      });
    }).catch(function (err) { if (etat === e) { if (e.verif) e.verif.dire(err.message); else KB.toast(err.message, 'erreur'); } });
  }

  function repondreVerification(e, carte, doute) {
    e.ton = e.verif.repondre(carte, doute);
    poser(e.ton);
    e.attenteDepart = carte.id;
    e.motsDepart = e.motsVeille;
    e.absences = 0;
    signaler('verifie', { carte: carte.id, numero: carte.number, nom: carte.name, n: carte.qty, ton: e.ton, doute: !!doute });
  }

  /** Rien chez moi, ou le numéro seul a parlé : le catalogue entier tranche, s'il y a du réseau. */
  function demanderAuCatalogue(e, lectures, autre, siRien) {
    poser('analyse');
    var vague = e.vague = (e.vague || 0) + 1;
    (e.recon ? e.recon.demander(lectures, autre) : Promise.resolve(null)).then(function (r) {
      if (etat !== e || !verifie(e) || vague !== e.vague) return;
      if (e.natif) { e.phase = 'veille'; natifMode(e, 'veille'); }
      if (r) repondreVerification(e, e.monde.carte(r.series.id, r.card.index) || e.verif.inconnue(r));
      else siRien();
    });
  }
  function conclureVerification(e, id) {
    signaler('rafale', { decision: id && id.carte && id.carte.number, lues: e.lectures.length });
    if (id && (id.plusieurs || (id.carte && !id.doute))) {
      e.phase = 'veille';
      natifMode(e, 'veille');
      if (id.carte) { repondreVerification(e, id.carte); return; }
      proposerVerification(e, id.plusieurs);
      return;
    }
    var nets = nettetes(e), lignes = lignesLues(e);
    demanderAuCatalogue(e, e.lectures, id && id.autre, function () {
      if (id && id.carte) repondreVerification(e, id.carte, true);
      else if (!e.recon) signalerUnMoment('analyse', 'Chargement…');
      else direRate(nets, lignes);
    });
  }
  function proposerVerification(e, cartes) {
    e.verif.proposer(cartes);
    e.ton = 'suivante';
    e.attenteDepart = '?';
    e.motsDepart = e.motsVeille;
    e.absences = 0;
    signaler('choix', { cartes: cartes.map(function (c) { return c.id; }) });
  }

  /** Dans un navigateur, la référence seule se lit ; l'illustration départage les séries de même total. */
  function traiterVerification(e, brut, emp, duree, mesure) {
    if (!e.recon) { poser('analyse', 'Chargement…'); return; }
    var lu = e.recon.lire(brut);
    lu.cartes.forEach(reference);
    var notes = lu.cartes.filter(function (c) { return pretes.get(String(c.id)); }).map(function (c) { return { c: c, s: correlation(emp, pretes.get(String(c.id))) }; }).sort(function (a, b) { return b.s - a.s; });
    var image = notes.length && notes[0].s >= SEUIL_IMAGE && (notes.length < 2 || notes[0].s - notes[1].s >= MARGE_IMAGE) ? notes[0].c : null;
    var vote = image ? 'c:' + image.id : lu.cartes.length === 1 ? 't:' + lu.cartes[0].id : lu.cartes.length ? 't:?' : lu.identifiant ? 'a:' + lu.identifiant : null;
    e.votes.push(vote);
    while (e.votes.length > VOTES) e.votes.shift();
    signaler('lecture', { texte: brut, vote: vote, ms: duree, moteur: 'tesseract', nettete: mesure && mesure.nettete, exactes: lu.cartes.map(function (c) { return c.number; }) });
    var presente = compterVue(e, vote || lu.brut, mesure), stable = majoritaire(e.votes);
    if (!stable || (e.bloque && e.bloque.slice(2) === stable.slice(2))) { direVue(e, presente); return; }
    Object.assign(e, { votes: [], bloque: stable, reference: emp, ecarts: 0 });
    if (stable === 't:?') { proposerVerification(e, lu.cartes); return; }
    if (stable.charAt(0) === 'a') { demanderAuCatalogue(e, [], stable.slice(2), function () { e.ton = 'illisible'; signalerUnMoment('illisible', 'Carte inconnue'); }); return; }
    var carte = lu.cartes.find(function (c) { return String(c.id) === stable.slice(2); }) || e.monde.carte(stable.slice(2).split(':')[0], stable.slice(2).split(':')[1]);
    // L'image ne confirme pas (reflets, visuel absent) : le numéro, lu trois fois, reste à comparer d'un œil.
    if (carte) repondreVerification(e, carte, stable.charAt(0) === 't');
  }


  /* ───────── Le cycle ───────── */
  function pauseLecture(e) { if (e.natif) natifPause(e); else webPause(e); }
  function reprendreLecture(e, carte) { leverRideau(e); if (e.natif) natifReprendre(e, carte); else webReprendre(e, carte); }

  function lancer() {
    var e = etat;
    e.ui.refus.hidden = true;
    e.ui.pause.hidden = true;
    e.ui.prepa.hidden = false;
    poser('prepare');
    var depart = e.natif ? demarrerNatif(e).then(function () { return null; }) : Promise.all([demarrerCamera(e), preparerMoteur()]).then(function (r) { return r[1]; });
    depart.then(function (moteurWeb) {
      if (etat !== e) return;
      e.ui.prepa.hidden = true;
      e.ui.lampe.hidden = !e.lampeDispo;
      e.derniereLecture = Date.now();
      poser('cherche');
      signaler('pret', { moteur: e.natif ? 'mlkit' : 'tesseract', resolution: e.resolution });
      if (e.natif) return;
      e.moteur = moteurWeb;
      if (!verifie(e)) precharger(e);
      clearTimeout(e.veille);
      e.veille = setTimeout(function () { veille(e); }, VEILLE_MS);
      // Une seule boucle de lecture : après une pause, la lecture d'avant peut encore être en cours.
      clearTimeout(e.minuteur);
      e.jeton = (e.jeton || 0) + 1;
      boucle(e, e.jeton);
    }, function (err) {
      if (etat !== e) return;
      if (e.natif) arreterNatif(e); else arreterCamera(e);
      e.ui.prepa.hidden = true;
      var nom = err && (err.name || err.code);
      e.ui.refusTxt.textContent = nom ? erreurCamera({ name: nom, message: err.message }) : 'Le lecteur n’a pas pu démarrer : ' + (err && err.message || 'erreur inconnue') + '.';
      e.ui.refus.hidden = false;
      e.ui.$('.reessayer').hidden = nom === 'NonSecurise';
      poser('refus');
      signaler('refus', { raison: err && (nom || err.message) });
    });
  }

  function mettreEnPause() {
    var e = etat;
    if (!e || e.enPause) return;
    e.enPause = true;
    e.enCliches = false;
    e.cliches = null;
    leverRideau(e);
    if (e.natif) arreterNatif(e); else arreterCamera(e);
    e.ui.pause.hidden = false;
    poser('pause');
    signaler('pause');
  }
  function reprendre() {
    var e = etat;
    if (!e) return;
    e.enPause = false;
    e.derniereLecture = Date.now();
    lancer();
  }
  // En arrière-plan, la caméra s'arrête ; pas pendant son démarrage : la boîte
  // de permission d'Android peut elle-même masquer la page.
  function quandCache() {
    var e = etat;
    if (document.hidden && e && !e.enPause && (e.flux || (e.natif && e.phase))) mettreEnPause();
  }
  // Le moteur natif n'a pas de boucle à lui : sans carte depuis 2 minutes, la pause.
  function surveiller() {
    var e = etat;
    if (!e || e.enPause || !e.natif || !e.phase) return;
    if (Date.now() - Math.max(e.derniereVue || 0, e.derniereLecture || 0) > PAUSE_MS && e.ui.confirmation.hidden) mettreEnPause();
  }

  /* ───────── Ouvrir, fermer ───────── */
  /** `mode` : « ajouter » (par défaut), depuis l'écran d'ajout ; « verifier », de partout. */
  function ouvrir(depuis, mode) {
    if (etat) fermer();
    var rappels = KB.lecteur.rappels();
    var champ = (depuis && depuis.closest && depuis.closest('[data-kb-champ]')) || document.querySelector('[data-kb-champ]');
    if (!rappels && mode !== 'verifier') { KB.toast('La caméra s’ouvre depuis l’écran d’ajout.'); return; }
    styleDocument();
    var natif = !!plugin();
    var ui = construire(natif);
    habiller(ui.hote, champ || document.body);
    var savoir = connaissance();
    etat = {
      ui: ui, champ: champ, savoir: savoir, natif: natif, votes: [], exactesVues: [], bloque: null, reference: null, ecarts: 0,
      occupe: false, tour: 0, enPause: false, connues: {}, prises: [], mesures: {}, lectures: [], presents: 0,
      toileBande: document.createElement('canvas'), toileEmpreinte: document.createElement('canvas'),
      derniereLecture: Date.now()
    };
    document.body.appendChild(ui.hote);
    poserDecor(etat, DECOR);
    chargerDecor().then(function (d) { var e = etat; if (e && e.ui === ui && !e.rideau) poserDecor(e, d); });
    document.documentElement.classList.add('kb-scan');
    rendrePlateau(null);

    ui.$('.fermer').addEventListener('click', function () { fermer(true); KB.rattraper(); });
    ui.clavier.addEventListener('click', function () {
      if (!verifie(etat)) { fermer(true); return; }
      fermer(false);
      KB.carnet.ouvrir({ onglet: 'tout', recherche: true });
    });
    ui.modes.addEventListener('click', function (x) { var b = x.target.closest('button'); if (b) changerMode(b.dataset.mode); });
    ui.$('.reessayer').addEventListener('click', lancer);
    ui.$('.reprendre').addEventListener('click', reprendre);
    ui.$('.oui').addEventListener('click', function () { repondre(true); });
    ui.$('.non').addEventListener('click', function () { repondre(false); });
    ui.validerLot.addEventListener('click', validerLot);
    ui.lampe.addEventListener('click', function () {
      var e = etat, allumee = ui.lampe.getAttribute('aria-pressed') !== 'true';
      var fait = e.natif ? plugin().lampe({ allumee: allumee }) : e.piste ? e.piste.applyConstraints({ advanced: [{ torch: allumee }] }) : Promise.reject();
      fait.then(function () { e.lampeAllumee = allumee; ui.lampe.setAttribute('aria-pressed', String(allumee)); }, function () { ui.lampe.hidden = true; });
    });
    // Le cadre bouge avec la fenêtre (rotation, clavier) : la caméra native doit le savoir.
    etat.auRedimensionnement = function () { if (etat && etat.natif && etat.phase) natifMode(etat, etat.ui.confirmation.hidden && etat.phase === 'veille' ? 'veille' : 'arret'); };
    window.addEventListener('resize', etat.auRedimensionnement);
    document.addEventListener('visibilitychange', quandCache);
    etat.surveillance = setInterval(surveiller, 5000);
    poserMode(etat, mode === 'verifier' ? 'verifier' : 'ajouter');
    lancer();
  }

  /**
   * Ferme le viseur ; rend true s'il était ouvert (pour le bouton retour d'Android). La carte
   * affichée en grand est alors gardée : le retour referme d'abord la carte, puis le viseur.
   */
  function fermer(versClavier) {
    if (!etat) return false;
    var e = etat;
    if (!versClavier && !e.ui.confirmation.hidden) { repondre(true); return true; }
    if (e.natif) arreterNatif(e); else arreterCamera(e);
    clearTimeout(e.minuteurBulle);
    clearTimeout(e.minuteurRideau);
    clearInterval(e.surveillance);
    window.removeEventListener('resize', e.auRedimensionnement);
    document.removeEventListener('visibilitychange', quandCache);
    etat = null;
    e.ui.hote.remove();
    document.documentElement.classList.remove('kb-scan', 'kb-scan-natif');
    signaler('ferme', { prises: e.prises.reduce(function (t, p) { return t + p.n; }, 0) });
    if (versClavier && !verifie(e)) {
      var champ = document.querySelector('[data-kb-champ] input');
      if (champ) champ.focus({ preventScroll: true });
    }
    return true;
  }

  window.KBLecteur = {
    /** Ce que kb/verifier/reconnaitre.js reprend : lire et décider, série par série. */
    outils: { identifier: identifier, analyser: analyser, normal: normal, chiffres: chiffres, langues: LANGUES },
    ouvrir: ouvrir,
    // Retour d'Android, sortie de l'écran : le clavier ne s'ouvre pas tout seul.
    fermer: function () { var verifiait = etat && verifie(etat), ferme = fermer(false); if (verifiait) KB.rattraper(); return ferme; },
    actif: function () { return !!etat; },
    // Exposés pour les essais : les mêmes analyses que pendant la lecture.
    analyser: function (texte) { return analyser(texte, connaissance()); },
    /** lectures : [{ lignes: [{ t, b: [x, y, l, h] en millièmes }] }], comme les rend la caméra native. */
    identifier: function (lectures, final) {
      var id = identifier(lectures.map(function (d) { return { lignes: d.lignes }; }), connaissance(), final !== false);
      return id && { numero: id.carte && id.carte.number, nom: id.carte && id.carte.name, autre: id.autre || null, sure: !!id.sure, mode: id.mode || null };
    },
    // Ce que fait le lecteur ouvert : moteur, résolution, dernières durées (ms) et netteté.
    diagnostic: function () {
      if (!etat) return null;
      var e = etat, p = e.piste, v = e.ui.video;
      var lire = function (f) { try { return p && p[f] ? p[f]() : null; } catch (x) { return null; } };
      return {
        moteur: e.natif ? 'mlkit' : 'tesseract', etat: e.etatAffiche, phase: e.phase || null,
        video: e.natif ? e.resolution : [v.videoWidth, v.videoHeight],
        mesures: Object.assign({}, e.mesures),
        prises: e.prises.map(function (x) { return { numero: x.carte.number, n: x.n }; }),
        confirmation: !e.ui.confirmation.hidden,
        reglages: lire('getSettings'), capacites: lire('getCapabilities')
      };
    },
    /** Pour les essais : fige le rideau dans une phase (« analyse », « trouvee », « rien ») ; null le lève. */
    rideau: function (phase, lu) {
      var e = etat;
      if (!e) return false;
      if (!phase) { leverRideau(e); return true; }
      baisserRideau(e);
      clearTimeout(e.minuteurRideau);
      avancerRideau(e, lu === undefined ? 0.5 : lu);
      phaseRideau(e, phase);
      return true;
    },
    /** Pour les essais : en mode « Vérifier », une rafale lue par le moteur natif (`lectures`, comme `identifier`), jusqu'à sa réponse. */
    verifier: function (lectures) {
      var e = etat;
      if (!e || !e.recon) return false;
      e.lectures = lectures.map(function (d) { return { lignes: d.lignes, nettete: 90 }; });
      conclureVerification(e, designer(e, e.lectures, true));
      return true;
    },
    /** Pour les essais : répondre à la carte affichée en grand, comme d'un toucher. */
    repondre: function (oui) { return repondre(!!oui); },
    /**
     * Pour les essais : lit une image fixe (photo, capture du viseur) comme le moteur du
     * navigateur lit la vidéo. zone : en pixels de l'image ; hauteurs : de la bande.
     */
    lire: function (source, zone, hauteurs) {
      var hs = hauteurs || [{ min: HAUTEUR_BANDE_MIN, max: HAUTEUR_BANDE_MAX }];
      var z = zone || { x: 0, y: 0, w: largeurSource(source), h: hauteurSource(source) };
      return preparerMoteur().then(function (moteurPret) {
        var savoir = connaissance(), toile = document.createElement('canvas'), resultats = [];
        var faire = function (k) {
          if (k >= hs.length * 2) return resultats;
          var inverser = k % 2 === 1, t = performance.now();
          bande(source, z, toile, inverser, hs[k >> 1]);
          var capture = Math.round(performance.now() - t), net = toile.nettete, debut = performance.now();
          return moteurPret.recognize(toile).then(function (r) {
            var lu = analyser(r.data.text, savoir);
            resultats.push({
              passe: (inverser ? 'i' : 'n') + (k >> 1), texte: r.data.text, nettete: net, capture: capture,
              ms: Math.round(performance.now() - debut),
              candidats: lu.candidats.map(function (x) { return x.carte.number; }), exactes: lu.exactes.map(function (c) { return c.number; })
            });
            return faire(k + 1);
          });
        };
        return faire(0);
      });
    },
    // La dernière bande envoyée au moteur du navigateur.
    apercu: function () { return etat && etat.toileBande.width ? etat.toileBande.toDataURL('image/png') : null; }
  };
})();
