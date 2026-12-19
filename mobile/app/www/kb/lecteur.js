/* Kibôtos mobile — le lecteur de cartes par la caméra.
 *
 * Le champ de saisie de l'écran d'ajout devient un viseur. On y lit la
 * référence imprimée en bas de la carte (« DLR FR 007/103 »), on la confronte
 * à la série affichée, et la carte entre dans le lot du thème ; puis on passe
 * à la suivante, sans quitter la caméra. Architecture : mobile/LECTEUR.md.
 *
 * Chargé à la demande par kb.js (KB.lecteur.ouvrir). Le moteur de lecture,
 * Tesseract.js, est servi depuis vendor/ : rien ne vient d'ailleurs.
 */
(function () {
  'use strict';

  var KB = window.KB;
  var VENDOR = KB.racine + 'vendor/tesseract/';

  /* Une carte fait 63 × 88 mm ; la référence est en bas à gauche. La bande
     lue déborde un peu du cadre : la carte n'y est jamais posée au millimètre. */
  var BANDES = [{ x0: 0.0, x1: 0.6, y0: 0.865, y1: 1.0 }, { x0: 0.0, x1: 0.6, y0: 0.9, y1: 1.035 }];
  var HAUTEUR_BANDE = 170;           // px envoyés au moteur : texte d'environ 30 px
  var VOTES = 3;                     // la même carte sur 2 lectures des 3 dernières
  var ANNULER_MS = 4000;
  var AIDE_MS = 9000;                // rien de lisible depuis 9 s : un conseil
  var PAUSE_MS = 120000;             // la batterie compte
  var DIFFERENTE = 0.55;             // corrélation sous laquelle l'image a changé
  var LANGUES = ['FR', 'EN', 'DE', 'IT', 'ES', 'PT', 'NL', 'PL', 'RU', 'JA', 'JP', 'KO', 'ZH', 'CN', 'TW', 'ID', 'TH'];

  /* Deux cadrages. « Carte » : la carte entière ; le texte propose, l'illustration
     confirme, la carte entre seule. « Référence » : on zoome sur la seule ligne de la
     référence, bien plus lisible ; mais sans l'illustration rien ne confirme, et le
     moteur peut se tromper toujours de la même façon (sur le banc, 147 lu « 157 »
     quatorze fois de suite). La carte lue y est donc proposée, et l'utilisateur
     l'ajoute d'un toucher. */
  var CLE_CADRAGE = 'kb.lecteur.cadrage', CLE_ZOOM = 'kb.lecteur.zoom.';
  var HAUTEURS_REFERENCE = [160, 240];   // px envoyés au moteur, à tour de rôle : la taille du texte dépend du zoom
  var VOTES_REFERENCE = 6;
  var LIBERER_REFERENCE_MS = 1000;       // plus rien de lisible depuis 1 s : la carte est partie
  var SUGGERER_REFERENCE_MS = 1500;      // lecture incertaine : la proposer après 1,5 s
  // Sans zoom de la caméra, on agrandit l'image : ça ne crée pas de pixels, mais
  // on vise mieux, et on garde la carte à la distance où l'objectif fait le point.
  var ZOOM_ECRAN_MAX = 4;
  var PALIERS = [1, 2, 3, 5];

  var etat = null;

  function signaler(type, detail) {
    try { window.dispatchEvent(new CustomEvent('kb-lecteur', { detail: Object.assign({ type: type }, detail || {}) })); } catch (e) { /* rien */ }
  }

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
      if (total === null) continue;
      res.totalVu = true;
      var debutLigne = t.lastIndexOf('\n', m.index) + 1;
      var cl = codeEtLangue(t.slice(Math.max(debutLigne, m.index - 14), m.index), savoir);
      var n = chiffres(m[1].slice(-3));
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
    var ctx = toile.getContext('2d', { willReadFrequently: true });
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

  /**
   * Cadrage « Référence » : une seule carte lue exactement → un vote « r » ; un seul
   * candidat incertain → « v ». Les deux ne font que proposer la carte.
   */
  function deciderReference(lu) {
    if (lu.exactes.length === 1) return { carte: lu.exactes[0], mode: 'exacte', vote: 'r:' + lu.exactes[0].id };
    if (!lu.exactes.length && lu.candidats.length === 1) {
      return { carte: lu.candidats[0].carte, mode: 'incertaine', vote: 'v:' + lu.candidats[0].carte.id };
    }
    return null;
  }

  /** Une carte d'une autre série, lue 2 fois sur les dernières lectures. */
  function autreReference(votes) {
    var compte = {};
    for (var i = 0; i < votes.length; i++) {
      var v = votes[i];
      if (!v || v.charAt(0) !== 'a') continue;
      compte[v] = (compte[v] || 0) + 1;
      if (compte[v] >= 2) return v;
    }
    return null;
  }

  /**
   * La carte que désignent au moins 2 des 6 dernières lectures, et aucune autre autant.
   * « sure » : lue exactement 2 fois au moins, et aucune autre carte lue exactement. Le
   * moteur lit de quatre façons à tour de rôle (boucle) ; sur une carte donnée, deux
   * seulement réussissent parfois : d'où 6 lectures.
   */
  function favoriteReference(votes) {
    var compte = {}, exactes = {}, meilleur = null, n1 = 0, n2 = 0;
    votes.forEach(function (v) {
      if (!v || 'rv'.indexOf(v.charAt(0)) < 0) return;
      var id = v.slice(2);
      compte[id] = (compte[id] || 0) + 1;
      if (v.charAt(0) === 'r') exactes[id] = (exactes[id] || 0) + 1;
    });
    Object.keys(compte).forEach(function (id) {
      if (compte[id] > n1) { n2 = n1; n1 = compte[id]; meilleur = id; } else if (compte[id] > n2) n2 = compte[id];
    });
    if (n1 < 2 || n1 <= n2) return null;
    var autresExactes = Object.keys(exactes).some(function (id) { return id !== meilleur; });
    return { id: meilleur, sure: (exactes[meilleur] || 0) >= 2 && !autresExactes };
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
  function borner(z, video) {
    var x = Math.max(0, z.x), y = Math.max(0, z.y);
    return { x: x, y: y, w: Math.max(1, Math.min(video.videoWidth, z.x + z.w) - x), h: Math.max(1, Math.min(video.videoHeight, z.y + z.h) - y) };
  }
  /** La bande de la référence, en niveaux de gris contrastés ; inversée une fois sur deux
      (le code est clair sur sombre, le numéro sombre sur clair). */
  function bande(video, zone, toile, inverser, hauteur) {
    var z = borner(zone, video);
    var h = hauteur, w = Math.round(h * z.w / z.h);
    toile.width = w; toile.height = h;
    var ctx = toile.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, z.x, z.y, z.w, z.h, 0, 0, w, h);
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, gris = new Uint8ClampedArray(n), hist = new Uint32Array(256), i;
    for (i = 0; i < n; i++) { var g = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000; gris[i] = g; hist[gris[i]]++; }
    // Étirement entre les 2 % les plus sombres et les 2 % les plus clairs.
    var bas = 0, haut = 255, cumul = 0;
    for (i = 0; i < 256; i++) { cumul += hist[i]; if (cumul > n * 0.02) { bas = i; break; } }
    cumul = 0;
    for (i = 255; i >= 0; i--) { cumul += hist[i]; if (cumul > n * 0.02) { haut = i; break; } }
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
    clavier: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M6 13.5h1M17 13.5h1M9 13.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lampe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4.5l-1.2 8.5h-2.6l-1.2-8.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    annuler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    valider: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    reference: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7.5" width="19" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 12h3M11.5 12h6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    carte: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 18h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  var STYLE = [
    ':host{all:initial;display:block;width:100%;contain:layout paint;font-family:var(--lecteur-police,"KB Inter",system-ui,sans-serif);',
    '--a:var(--lecteur-accent,#FFD60A);--f:var(--lecteur-fond,#14161d);--e:var(--lecteur-encre,#f5f6f8);--r:var(--lecteur-rayon,16px)}',
    '*{box-sizing:border-box}',
    '[hidden]{display:none!important}',
    '.viseur{position:relative;width:100%;display:flex;flex-direction:column;background:var(--f);color:var(--e);border-radius:var(--r);overflow:hidden;isolation:isolate;-webkit-tap-highlight-color:transparent}',
    /* L'image seule en haut : rien ne recouvre le cadre, ni la bande de la référence. */
    /* touch-action : le pincement zoome la caméra, pas la page. */
    '.scene{position:relative;height:var(--lecteur-hauteur,min(54svh,112vw,480px));min-height:300px;background:#000;overflow:hidden;color:#fff;touch-action:none}',
    'video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}',
    /* Le cadre de la carte : hors du cadre, l'image est voilée. */
    '.cadre{position:absolute;left:50%;top:54%;height:80%;aspect-ratio:63/88;transform:translate(-50%,-50%);border-radius:4.6%/3.3%;box-shadow:0 0 0 100vmax rgba(4,6,10,.5);transition:box-shadow .25s}',
    '.coin{position:absolute;width:22%;aspect-ratio:1;border:0 solid var(--a);opacity:.95;transition:border-color .2s,transform .3s}',
    '.coin.hg{left:-3px;top:-3px;border-left-width:var(--lecteur-trait,4px);border-top-width:var(--lecteur-trait,4px);border-top-left-radius:14px}',
    '.coin.hd{right:-3px;top:-3px;border-right-width:var(--lecteur-trait,4px);border-top-width:var(--lecteur-trait,4px);border-top-right-radius:14px}',
    '.coin.bg{left:-3px;bottom:-3px;border-left-width:var(--lecteur-trait,4px);border-bottom-width:var(--lecteur-trait,4px);border-bottom-left-radius:14px}',
    '.coin.bd{right:-3px;bottom:-3px;border-right-width:var(--lecteur-trait,4px);border-bottom-width:var(--lecteur-trait,4px);border-bottom-right-radius:14px}',
    /* Là où se lit la référence. */
    '.bande{position:absolute;left:1.5%;width:57%;top:89%;height:9.5%;border:2px dashed var(--a);border-radius:6px;background:color-mix(in srgb,var(--a) 12%,transparent);overflow:hidden}',
    '.balai{position:absolute;top:0;bottom:0;width:30%;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--a) 55%,transparent),transparent);animation:balai 1.4s ease-in-out infinite alternate;opacity:0}',
    '.viseur[data-etat="cherche"] .balai,.viseur[data-etat="lit"] .balai{opacity:1}',
    '@keyframes balai{from{left:-30%}to{left:100%}}',
    '.indice{position:absolute;left:1.5%;bottom:calc(11% + 6px);font-size:12px;font-weight:600;letter-spacing:.02em;color:#fff;background:rgba(4,6,10,.72);padding:3px 8px;border-radius:999px;white-space:nowrap}',
    /* Cadrage « Référence » : une fenêtre large au milieu, la seule ligne à lire. */
    '.fenetre{position:absolute;left:50%;top:46%;width:88%;aspect-ratio:3.4/1;transform:translate(-50%,-50%);border-radius:10px;box-shadow:0 0 0 100vmax rgba(4,6,10,.5);transition:box-shadow .25s}',
    '.fenetre .coin{width:auto;height:40%}',
    '.fenetre .piste{position:absolute;inset:0;overflow:hidden;border-radius:inherit}',
    '.fenetre .indice{left:0;bottom:calc(100% + 10px)}',
    '.viseur[data-cadrage="reference"] .cadre,.viseur[data-cadrage="carte"] .fenetre{display:none}',
    '.viseur[data-etat="ajoutee"] .fenetre{box-shadow:0 0 0 100vmax rgba(4,6,10,.5),0 0 0 4px var(--a),0 0 32px 6px color-mix(in srgb,var(--a) 60%,transparent)}',
    '.viseur[data-etat="ajoutee"] .fenetre .coin{transform:scale(1.06)}',
    '.viseur[data-etat="plein"] .fenetre,.viseur[data-etat="autre"] .fenetre{box-shadow:0 0 0 100vmax rgba(4,6,10,.62)}',
    /* Le zoom, sur l'image comme dans l'appareil photo : sous la fenêtre, ou à droite de la carte. */
    '.zooms{position:absolute;z-index:2;display:flex;gap:6px}',
    '.viseur[data-cadrage="reference"] .zooms{left:50%;bottom:12px;transform:translateX(-50%)}',
    '.viseur[data-cadrage="carte"] .zooms{right:8px;top:54%;transform:translateY(-50%);flex-direction:column}',
    '.zooms button{min-width:44px;height:44px;padding:0 8px;border-radius:999px;background:rgba(4,6,10,.62);color:#fff;font-size:13.5px;font-weight:700;font-variant-numeric:tabular-nums}',
    '.zooms button[aria-pressed="true"]{background:var(--a);color:#111}',
    /* Le choix du cadrage, sous l'image. */
    '.cadrages{display:flex;align-self:center;gap:3px;padding:3px;border-radius:999px;background:color-mix(in srgb,var(--e) 10%,transparent)}',
    '.cadrages button{min-height:40px;padding:0 14px;border-radius:999px;font-size:13.5px;font-weight:700;display:inline-flex;align-items:center;gap:6px}',
    '.cadrages button svg{width:18px;height:18px}',
    '.cadrages button[aria-checked="true"]{background:var(--lecteur-bouton,var(--a));color:var(--lecteur-bouton-encre,#111)}',
    /* Carte reconnue : le cadre s'allume. */
    '.viseur[data-etat="ajoutee"] .cadre{box-shadow:0 0 0 100vmax rgba(4,6,10,.5),0 0 0 4px var(--a),0 0 32px 6px color-mix(in srgb,var(--a) 60%,transparent)}',
    '.viseur[data-etat="ajoutee"] .coin{transform:scale(1.06)}',
    '.viseur[data-etat="plein"] .cadre,.viseur[data-etat="autre"] .cadre{box-shadow:0 0 0 100vmax rgba(4,6,10,.62)}',
    /* Barre du haut. */
    '.haut{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:10px;z-index:2}',
    '.serie{flex:0 1 auto;min-width:0;margin:0 auto;text-align:center;font-size:13px;font-weight:700;letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(4,6,10,.62);padding:5px 10px;border-radius:999px}',
    'button{font:inherit;color:inherit;cursor:pointer;border:0;-webkit-tap-highlight-color:transparent}',
    'button:focus-visible{outline:3px solid var(--a);outline-offset:2px}',
    '.rond{min-width:44px;height:44px;border-radius:999px;background:rgba(4,6,10,.62);display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;font-size:14px;font-weight:600}',
    '.rond svg{width:22px;height:22px}',
    '.rond[aria-pressed="true"]{background:var(--a);color:#111}',
    /* Bas : l'état, puis la dernière carte ajoutée. */
    '.bas{padding:10px;display:flex;flex-direction:column;gap:8px}',
    '.etat{margin:0;text-align:center;font-size:14px;line-height:1.35;font-weight:600;min-height:38px;display:flex;align-items:center;justify-content:center}',
    '.prise{display:flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--e) 7%,var(--f));color:var(--e);border:1px solid color-mix(in srgb,var(--e) 22%,transparent);border-radius:calc(var(--r) * .75);padding:6px}',
    '.prise img{width:36px;height:50px;object-fit:cover;border-radius:4px;flex:none;background:#0002}',
    '.prise .t{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.prise b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.prise small{font-size:12.5px;opacity:.85}',
    '.prise:not(.suggestion) small::after{content:var(--lecteur-mot," · ajoutée")}',
    '.suggestion{border:2px dashed var(--e)}',
    '.suggestion .oui{background:var(--lecteur-bouton,var(--a));color:var(--lecteur-bouton-encre,#111);padding:0 14px}',
    '.suggestion small::after{content:" · c’est elle ?"}',
    '.prise .act{min-width:44px;height:44px;border-radius:calc(var(--r) * .6);background:color-mix(in srgb,var(--e) 12%,transparent);display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:0 10px;font-weight:700;font-size:14px}',
    '.prise .act svg{width:20px;height:20px}',
    '.viseur.anime .prise{animation:monte .38s cubic-bezier(.2,.9,.3,1.2)}',
    '@keyframes monte{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}',
    '.panneau{display:flex;flex-direction:column;align-items:stretch;gap:8px;color:var(--e);padding:2px 0}',
    '.panneau p{margin:0;font-size:14px;line-height:1.4}',
    '.plein-btn{min-height:46px;border-radius:calc(var(--r) * .6);background:var(--lecteur-bouton,var(--a));color:var(--lecteur-bouton-encre,#111);font-weight:700;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:8px}',
    '.plein-btn svg{width:20px;height:20px}',
    '.second{min-height:44px;padding:0 16px;border-radius:calc(var(--r) * .6);background:rgba(255,255,255,.16);color:#fff;font-weight:600}',
    /* Préparation, refus : au milieu. */
    '.centre{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;z-index:3;background:rgba(4,6,10,.86);color:#fff}',
    '.centre p{margin:0;font-size:15px;line-height:1.45;max-width:30ch}',
    '.roue{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:var(--a);animation:roue .9s linear infinite}',
    '@keyframes roue{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.balai,.roue{animation:none}.viseur.anime .prise{animation:none}.cadre,.fenetre,.coin{transition:none}}'
  ].join('');

  function construire() {
    var hote = document.createElement('div');
    hote.className = 'kb-lecteur-hote';
    var ombre = hote.attachShadow({ mode: 'open' });
    ombre.innerHTML = '<style>' + STYLE + '</style>' +
      '<div class="viseur" data-etat="prepare" role="region" aria-label="Lecture d’une carte par la caméra">' +
        '<div class="scene">' +
        '<video playsinline muted autoplay disablepictureinpicture></video>' +
        '<div class="cadre" aria-hidden="true"><i class="coin hg"></i><i class="coin hd"></i><i class="coin bg"></i><i class="coin bd"></i>' +
          '<div class="bande"><i class="balai"></i></div><span class="indice">Référence ici</span></div>' +
        '<div class="fenetre" aria-hidden="true"><i class="coin hg"></i><i class="coin hd"></i><i class="coin bg"></i><i class="coin bd"></i>' +
          '<div class="piste"><i class="balai"></i></div><span class="indice"></span></div>' +
        '<div class="zooms" role="group" aria-label="Zoom" hidden></div>' +
        '<div class="haut">' +
          '<button type="button" class="rond clavier" aria-label="Revenir au clavier">' + ICONES.clavier + '<span>Clavier</span></button>' +
          '<span class="serie"></span>' +
          '<button type="button" class="rond lampe" aria-label="Lampe" aria-pressed="false" hidden>' + ICONES.lampe + '</button>' +
        '</div>' +
        '</div>' +
        '<div class="bas">' +
          '<div class="cadrages" role="radiogroup" aria-label="Cadrage">' +
            '<button type="button" role="radio" data-cadrage="reference">' + ICONES.reference + 'Référence</button>' +
            '<button type="button" role="radio" data-cadrage="carte">' + ICONES.carte + 'Carte entière</button></div>' +
          '<p class="etat" role="status" aria-live="polite"></p>' +
          '<div class="prise" hidden><img alt=""><span class="t"><b></b><small></small></span>' +
            '<button type="button" class="act plus" aria-label="Un exemplaire de plus">' + ICONES.plus + '1</button>' +
            '<button type="button" class="act annuler" aria-label="Annuler cet ajout">' + ICONES.annuler + '</button></div>' +
          '<div class="prise suggestion" hidden><img alt=""><span class="t"><b></b><small></small></span>' +
            '<button type="button" class="act oui">' + ICONES.plus + 'Ajouter</button></div>' +
          '<div class="panneau plein" hidden><p>' + window.KB.booster.refus() + '</p>' +
            '<button type="button" class="plein-btn">' + ICONES.valider + 'Valider et continuer</button></div>' +
        '</div>' +
        '<div class="centre prepa"><span class="roue" aria-hidden="true"></span><p>Préparation du lecteur…</p></div>' +
        '<div class="centre refus" hidden><p class="refus-txt"></p>' +
          '<button type="button" class="plein-btn reessayer">Réessayer</button>' +
          '<button type="button" class="second retour">Revenir au clavier</button></div>' +
        '<div class="centre pause" hidden><p>Caméra en pause, pour la batterie.</p>' +
          '<button type="button" class="plein-btn reprendre">Reprendre</button></div>' +
      '</div>';
    var $ = function (s) { return ombre.querySelector(s); };
    return {
      hote: hote, viseur: $('.viseur'), scene: $('.scene'), video: $('video'), cadre: $('.cadre'), fenetre: $('.fenetre'), serie: $('.serie'), lampe: $('.lampe'),
      zooms: $('.zooms'), cadrages: $('.cadrages'),
      etat: $('.etat'), prise: $('.prise:not(.suggestion)'), suggestion: $('.suggestion'), plein: $('.plein'), prepa: $('.prepa'), refus: $('.refus'), refusTxt: $('.refus-txt'),
      pause: $('.pause'), $: $
    };
  }

  /* ───────── Le cycle ───────── */
  function texte(t) { if (etat && etat.ui.etat.textContent !== t) etat.ui.etat.textContent = t; }
  function poser(nom) { if (etat) etat.ui.viseur.setAttribute('data-etat', nom); }

  function trouverChamp(depuis) {
    return (depuis && depuis.closest && depuis.closest('[data-kb-champ]')) || document.querySelector('[data-kb-champ]');
  }

  /** Le thème peut reconstruire son écran : on suit son champ, sinon on ferme. */
  function rattacher() {
    if (!etat) return;
    var champ = document.querySelector('[data-kb-champ]');
    if (!champ) { fermer(); return; }
    if (!champ.contains(etat.ui.hote)) {
      if (etat.champ && etat.champ !== champ) etat.champ.classList.remove('kb-camera');
      etat.champ = champ;
      champ.classList.add('kb-camera');
      champ.appendChild(etat.ui.hote);
      etat.ui.video.play().catch(function () {});
    }
  }

  function styleDocument() {
    if (document.getElementById('kb-lecteur-style')) return;
    var st = document.createElement('style');
    st.id = 'kb-lecteur-style';
    // Le champ du thème garde son cadre ; son contenu s'efface devant le viseur.
    st.textContent = '[data-kb-champ].kb-camera{display:block!important;height:auto!important;min-height:0!important;padding:0!important}' +
      '[data-kb-champ].kb-camera>:not(.kb-lecteur-hote){display:none!important}';
    document.head.appendChild(st);
  }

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

  function demarrerCamera() {
    var ui = etat.ui;
    ui.refus.hidden = true;
    ui.pause.hidden = true;
    ui.prepa.hidden = false;
    poser('prepare');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ name: 'NonSecurise' });
    // 3 840 × 2 160 quand la caméra le donne : le numéro de la carte n'a que 1,3 mm de haut,
    // et le WebView d'Android n'ouvre pas le zoom de la caméra. Ne pas y ajouter
    // « zoom: true » : sur Android, il fait préférer la caméra avant (essayé sur l'émulateur).
    // La caméra arrière est exigée quand elle existe : à cette résolution, une caméra avant
    // plus fine l'emporterait sur une arrière modeste.
    var video = function (cote) { return { facingMode: cote, width: { ideal: 3840 }, height: { ideal: 2160 } }; };
    var demander = function (v) { return navigator.mediaDevices.getUserMedia({ audio: false, video: v }); };
    return demander(video({ exact: 'environment' })).catch(function (err) {
      if (err && (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) return demander(video({ ideal: 'environment' }));
      throw err;
    }).then(function (flux) {
      if (!etat) { flux.getTracks().forEach(function (p) { p.stop(); }); return; }
      etat.flux = flux;
      var piste = flux.getVideoTracks()[0];
      etat.piste = piste;
      var cap = piste && piste.getCapabilities ? piste.getCapabilities() : {};
      if (cap.focusMode && cap.focusMode.indexOf('continuous') >= 0) piste.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () {});
      ui.lampe.hidden = !cap.torch;
      ui.video.srcObject = flux;
      return ui.video.play().then(function () { signaler('camera', { largeur: ui.video.videoWidth, hauteur: ui.video.videoHeight }); }, function () {});
    });
  }

  function arreterCamera() {
    if (!etat) return;
    clearTimeout(etat.minuteur);
    clearInterval(etat.veille);
    if (etat.flux) etat.flux.getTracks().forEach(function (p) { p.stop(); });
    etat.flux = null; etat.piste = null;
    etat.ui.video.srcObject = null;
  }

  /* ───────── Zoom ───────── */
  function formatZoom(v) { return String(Math.round(v * 10) / 10).replace('.', ',') + '×'; }
  function lireRetenu(cle) { try { return localStorage.getItem(cle); } catch (x) { return null; } }
  function retenir(cle, valeur) { try { localStorage.setItem(cle, valeur); } catch (x) { /* navigation privée */ } }

  /** Le zoom de la caméra quand le navigateur l'ouvre (de vrais pixels en plus) ; sinon celui de l'image. */
  function preparerZoom(e) {
    var cap = {}, reglages = {};
    try {
      cap = e.piste && e.piste.getCapabilities ? e.piste.getCapabilities() : {};
      reglages = e.piste && e.piste.getSettings ? e.piste.getSettings() : {};
    } catch (x) { /* rien */ }
    var z = cap.zoom;
    var materiel = !!(z && typeof z.max === 'number' && typeof z.min === 'number' && z.max >= Math.max(1, z.min) + 0.2);
    e.zoom = materiel
      ? { materiel: true, min: Math.max(1, z.min), max: z.max, pas: z.step > 0 ? z.step : 0.1, valeur: reglages.zoom || 1, voulu: null, enCours: false }
      : { materiel: false, min: 1, max: ZOOM_ECRAN_MAX, pas: 0.1, valeur: 1 };
    e.ui.video.style.transform = '';
    var paliers = PALIERS.filter(function (p) { return p >= e.zoom.min - 0.01 && p <= e.zoom.max + 0.01; });
    if (paliers.length < 2 && e.zoom.max > e.zoom.min + 0.2) paliers.push(Math.floor(e.zoom.max * 10) / 10);
    var boite = e.ui.zooms;
    boite.textContent = '';
    paliers.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.zoom = String(p);
      b.setAttribute('aria-label', 'Zoom ' + formatZoom(p));
      b.addEventListener('click', function () { if (etat === e) { appliquerZoom(e, p); retenirZoom(e); } });
      boite.appendChild(b);
    });
    boite.hidden = paliers.length < 2;
    appliquerZoom(e, zoomRetenu(e));
    signaler('zoom', { materiel: e.zoom.materiel, min: e.zoom.min, max: e.zoom.max, valeur: e.zoom.valeur });
  }
  function zoomRetenu(e) {
    var v = Number(lireRetenu(CLE_ZOOM + e.cadrage));
    if (v > 0) return v;
    return e.cadrage === 'reference' ? Math.min(2, e.zoom.max) : 1;
  }
  function retenirZoom(e) { if (e.zoom) retenir(CLE_ZOOM + e.cadrage, String(Math.round(e.zoom.valeur * 10) / 10)); }

  function appliquerZoom(e, voulu) {
    var z = e.zoom;
    if (!z) return;
    var v = Math.min(z.max, Math.max(z.min, Math.round(voulu / z.pas) * z.pas));
    z.valeur = v;
    afficherZoom(e);
    if (!z.materiel) { e.ui.video.style.transform = v > 1.001 ? 'scale(' + v + ')' : ''; return; }
    // Pendant un pincement, une seule demande à la fois à la caméra, toujours la dernière valeur.
    z.voulu = v;
    if (z.enCours || !e.piste) return;
    (function envoyer() {
      var x = z.voulu;
      z.voulu = null;
      z.enCours = true;
      e.piste.applyConstraints({ advanced: [{ zoom: x }] }).catch(function () {}).then(function () {
        z.enCours = false;
        if (z.voulu !== null && etat === e && e.piste) envoyer();
      });
    })();
  }
  function afficherZoom(e) {
    var v = e.zoom.valeur, boutons = Array.prototype.slice.call(e.ui.zooms.querySelectorAll('button')), actif = null;
    boutons.forEach(function (b) { if (Number(b.dataset.zoom) <= v + 0.05) actif = b; });
    boutons.forEach(function (b) {
      var p = Number(b.dataset.zoom);
      b.setAttribute('aria-pressed', String(b === actif));
      b.textContent = b === actif && Math.abs(p - v) > 0.05 ? formatZoom(v) : formatZoom(p);
    });
  }
  function ecart(touches) { return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY) || 1; }
  function brancherPincement(e) {
    var pince = null;
    e.ui.scene.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 2 || etat !== e || !e.zoom) return;
      pince = { d: ecart(ev.touches), z: e.zoom.valeur };
      ev.preventDefault();
    }, { passive: false });
    e.ui.scene.addEventListener('touchmove', function (ev) {
      if (!pince || ev.touches.length !== 2 || etat !== e) return;
      ev.preventDefault();
      appliquerZoom(e, pince.z * ecart(ev.touches) / pince.d);
    }, { passive: false });
    var fin = function (ev) { if (pince && ev.touches.length < 2) { pince = null; retenirZoom(e); } };
    e.ui.scene.addEventListener('touchend', fin);
    e.ui.scene.addEventListener('touchcancel', fin);
  }

  /* ───────── Cadrage ───────── */
  function consigne(e) {
    return e.cadrage === 'reference'
      ? 'Zoomez sur la référence, en bas à gauche de la carte, et placez-la dans le cadre.'
      : 'Placez la carte dans le cadre, la référence en bas à gauche.';
  }
  function exempleReference(savoir) {
    var c = savoir.cartes.find(function (x) { return /^\d+\/\d+$/.test(String(x.number || '').replace(/\s+/g, '')); }) || savoir.cartes[0];
    var t = [savoir.code, savoir.langue, c && c.number].filter(Boolean).join(' ');
    return t ? 'Ex. : ' + t : 'Référence ici';
  }
  function changerCadrage(e, cadrage, garder) {
    e.cadrage = cadrage === 'carte' ? 'carte' : 'reference';
    if (garder) retenir(CLE_CADRAGE, e.cadrage);
    e.ui.viseur.setAttribute('data-cadrage', e.cadrage);
    e.ui.cadrages.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.cadrage === e.cadrage)); });
    e.votes = []; e.bloque = null; e.reference = null; e.enAttente = null;
    e.candidatRef = null; e.videDepuis = 0; e.serieSuggeree = 0;
    e.ui.suggestion.hidden = true;
    if (e.zoom) appliquerZoom(e, zoomRetenu(e));
    if (!e.moteur || e.enPause) return;
    if (!e.plein) { poser('cherche'); texte(consigne(e)); }
    // La lecture en cours a été faite dans l'autre cadrage : on l'ignore.
    clearTimeout(e.minuteur);
    e.jeton = (e.jeton || 0) + 1;
    boucle(e.jeton);
  }

  function lancer() {
    var e = etat;
    Promise.all([demarrerCamera(), preparerMoteur()]).then(function (r) {
      if (etat !== e) return;
      e.moteur = r[1];
      e.ui.prepa.hidden = true;
      e.depuis = Date.now();
      e.derniereLecture = Date.now();
      preparerZoom(e);
      precharger(e);
      clearInterval(e.veille);
      e.veille = setInterval(veiller, 150);
      poser('cherche');
      texte(consigne(e));
      signaler('pret');
      // Une seule boucle de lecture : après une pause, la lecture d'avant peut encore être en cours.
      clearTimeout(e.minuteur);
      e.jeton = (e.jeton || 0) + 1;
      boucle(e.jeton);
    }, function (err) {
      if (etat !== e) return;
      arreterCamera();
      e.ui.prepa.hidden = true;
      e.ui.refusTxt.textContent = err && err.name ? erreurCamera(err) : 'Le lecteur n’a pas pu démarrer : ' + (err && err.message || 'erreur inconnue') + '.';
      e.ui.refus.hidden = false;
      e.ui.$('.reessayer').hidden = err && err.name === 'NonSecurise';
      poser('refus');
      signaler('refus', { raison: err && (err.name || err.message) });
    });
  }

  /** Ce que la caméra voit de la carte : son illustration, ou la ligne de la référence. */
  function empreinte(e) {
    var v = e.ui.video;
    if (e.cadrage === 'reference') {
      var f = sousElement(v, e.ui.fenetre);
      return { fenetre: f, sig: signature(v, f.x, f.y, f.w, f.h, e.toileEmpreinte) };
    }
    var cadre = sousElement(v, e.ui.cadre);
    return { cadre: cadre, sig: signature(v, cadre.x + ZONE.x * cadre.w, cadre.y + ZONE.y * cadre.h, ZONE.w * cadre.w, ZONE.h * cadre.h, e.toileEmpreinte) };
  }

  /**
   * Toutes les 150 ms, indépendamment de la lecture (qui peut prendre une
   * seconde) : la carte ajoutée est-elle partie ? celle qui attend un lot
   * plein est-elle toujours là ? l'image seule désigne-t-elle une carte ?
   */
  function veiller() {
    var e = etat;
    if (!e || e.enPause || !e.moteur) return;
    var v = e.ui.video;
    if (v.readyState < 2 || !v.videoWidth) return;
    var sig = empreinte(e).sig;
    // Cadrage « Référence » : l'image de la ligne change au moindre tremblement quand on
    // zoome ; c'est la lecture qui dit que la carte est partie (traiter).
    if (e.cadrage === 'carte' && e.bloque && e.reference) {
      e.ecarts = correlation(sig, e.reference) < DIFFERENTE ? e.ecarts + 1 : 0;
      if (e.ecarts >= 2) {
        e.bloque = null; e.reference = null; e.votes = [];
        if (!e.plein) { poser('cherche'); texte('Carte suivante : placez-la dans le cadre.'); }
      }
    }
    if (e.enAttente && correlation(sig, e.enAttente.sig) < DIFFERENTE) {
      e.enAttente = null;
      texte('Le lot est plein : validez-le pour continuer.');
    }
    if (e.cadrage === 'carte') suggerer(e, sig);
  }

  function montrerSuggestion(e, carte, message, detail) {
    var p = e.ui.suggestion;
    if (!p.hidden && p.dataset.id === String(carte.id)) return;
    p.dataset.id = String(carte.id);
    p.querySelector('img').src = carte.image || '';
    p.querySelector('b').textContent = carte.name;
    p.querySelector('small').textContent = carte.number;
    p.hidden = false;
    e.ui.prise.hidden = true;
    texte(message);
    signaler('suggestion', Object.assign({ carte: carte.id, numero: carte.number, cadrage: e.cadrage }, detail || {}));
  }

  /** Cadrage « Référence » : la carte lue est proposée ; l'utilisateur l'ajoute d'un toucher. */
  function proposerReference(e) {
    var p = e.ui.suggestion;
    var f = e.plein ? null : favoriteReference(e.votes);
    // La carte qu'on vient d'ajouter n'est plus proposée tant qu'elle reste devant
    // l'objectif ; une autre carte lue, elle, est partie.
    if (f && e.bloque) {
      if (e.bloque.slice(2) === f.id) f = null;
      else { e.bloque = null; e.reference = null; }
    }
    if (!f) {
      e.candidatRef = null;
      var partie = e.videDepuis && Date.now() - e.videDepuis >= LIBERER_REFERENCE_MS;
      if (!p.hidden && (e.bloque || e.plein || partie)) p.hidden = true;
      return !p.hidden;
    }
    if (!e.candidatRef || e.candidatRef.id !== f.id) e.candidatRef = { id: f.id, depuis: Date.now() };
    var carte = e.savoir.parId.get(f.id);
    if (!carte || (!f.sure && Date.now() - e.candidatRef.depuis < SUGGERER_REFERENCE_MS)) return !p.hidden;
    montrerSuggestion(e, carte, f.sure ? 'Référence lue : touchez « Ajouter » si c’est la bonne carte.' : 'Lecture incertaine : comparez l’image avant d’ajouter.', { sure: f.sure });
    return true;
  }

  function suggerer(e, sig) {
    var t1 = null, s1 = -2, s2 = -2;
    if (e.deckPret && !e.bloque && !e.plein) {
      e.savoir.cartes.forEach(function (c) {
        var r = pretes.get(String(c.id));
        if (!r) return;
        var s = correlation(sig, r);
        if (s > s1) { s2 = s1; s1 = s; t1 = c; } else if (s > s2) s2 = s;
      });
    }
    var net = t1 && s1 >= SEUIL_SUGGERE && s1 - s2 >= MARGE_SUGGEREE;
    e.serieSuggeree = net && e.suggereeId === t1.id ? e.serieSuggeree + 1 : net ? 1 : 0;
    e.suggereeId = net ? t1.id : null;
    var p = e.ui.suggestion;
    if (e.serieSuggeree >= SUGGERE_APRES) {
      montrerSuggestion(e, t1, 'La référence reste illisible. Est-ce bien cette carte ?', { score: Math.round(s1 * 1000) / 1000, marge: Math.round((s1 - s2) * 1000) / 1000 });
    } else if (!p.hidden && !net) {
      p.hidden = true;
    }
  }

  function boucle(jeton) {
    var e = etat;
    if (!e || e.enPause || jeton !== e.jeton) return;
    var suite = function (ms) { e.minuteur = setTimeout(function () { boucle(jeton); }, ms); };
    var v = e.ui.video;
    if (e.occupe || v.readyState < 2 || !v.videoWidth) { suite(120); return; }
    if (Date.now() - e.derniereLecture > PAUSE_MS) { mettreEnPause(); return; }
    if (e.plein) { suite(250); return; }

    var vue = empreinte(e), emp = vue.sig, toile;

    // Quatre façons de lire, à tour de rôle : clair sur sombre ou l'inverse, et deux bandes
    // (carte : deux hauteurs, elle n'est jamais posée au millimètre ; référence : deux
    // tailles d'image, le texte est plus ou moins grand selon le zoom).
    e.tour = (e.tour || 0) + 1;
    var inverser = e.tour % 2 === 1, variante = (e.tour >> 1) % 2;
    if (e.cadrage === 'reference') {
      var f = vue.fenetre;
      toile = bande(v, { x: f.x - f.w * 0.03, y: f.y - f.h * 0.12, w: f.w * 1.06, h: f.h * 1.24 }, e.toileBande, inverser, HAUTEURS_REFERENCE[variante]);
    } else {
      var cadre = vue.cadre, zone = BANDES[variante];
      toile = bande(v, {
        x: cadre.x + zone.x0 * cadre.w, y: cadre.y + zone.y0 * cadre.h,
        w: (zone.x1 - zone.x0) * cadre.w, h: (zone.y1 - zone.y0) * cadre.h
      }, e.toileBande, inverser, HAUTEUR_BANDE);
    }
    e.occupe = true;
    var debut = Date.now();
    e.moteur.recognize(toile).then(function (r) {
      if (etat !== e) return;
      e.occupe = false;
      if (e.enPause || jeton !== e.jeton) return;
      traiter(r.data.text, emp, Date.now() - debut, (inverser ? 'i' : 'n') + variante);
      suite(40);
    }, function () {
      if (etat !== e) return;
      e.occupe = false;
      suite(400);
    });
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

  function traiter(brut, emp, duree, passe) {
    var e = etat;
    var reference = e.cadrage === 'reference';
    var lu = analyser(brut, e.savoir);
    var choix = lu.autre ? null : reference ? deciderReference(lu) : decider(lu, emp, e);
    var vote = lu.autre ? 'a:' + lu.autre : !choix ? null : reference ? choix.vote : (choix.mode === 'texte' ? 't:' : 'c:') + choix.carte.id;
    e.votes.push(vote);
    while (e.votes.length > (reference ? VOTES_REFERENCE : VOTES)) e.votes.shift();
    var arrondi = function (x) { return typeof x === 'number' ? Math.round(x * 1000) / 1000 : null; };
    signaler('lecture', {
      texte: brut, vote: vote, ms: duree, cadrage: e.cadrage, passe: passe,
      candidats: lu.candidats.map(function (x) { return x.carte.number; }), exactes: lu.exactes.map(function (c) { return c.number; }),
      mode: choix && choix.mode, score: choix && arrondi(choix.s), marge: choix && arrondi(choix.marge)
    });
    if (vote || lu.candidats.length) e.derniereLecture = Date.now();

    if (reference) {
      // La carte ajoutée est partie quand plus rien n'est lisible depuis 1 s.
      if (vote || lu.brut || lu.candidats.length) e.videDepuis = 0;
      else if (!e.videDepuis) e.videDepuis = Date.now();
      if (e.videDepuis && Date.now() - e.videDepuis >= LIBERER_REFERENCE_MS) {
        e.votes = [];
        if (e.bloque) {
          e.bloque = null; e.reference = null;
          if (!e.plein) { poser('cherche'); texte('Carte suivante : zoomez sur sa référence.'); }
        }
      }
    }

    var stable = reference ? autreReference(e.votes) : majoritaire(e.votes);
    if (!stable) {
      if (reference && proposerReference(e)) return;
      if (e.bloque) return;
      if (lu.brut || lu.candidats.length) { poser('lit'); texte('Lecture de la référence…'); }
      else if (Date.now() - e.derniereLecture > AIDE_MS) {
        poser('cherche');
        texte(reference
          ? 'Rien de lisible : placez la référence dans le cadre, zoomez ou reculez un peu pour la netteté' + (e.ui.lampe.hidden ? '.' : ', ou allumez la lampe.')
          : 'Rien de lisible : approchez la carte, évitez les reflets' + (e.ui.lampe.hidden ? '.' : ', ou allumez la lampe.'));
      }
      return;
    }
    if (stable === e.bloque) return;

    if (stable.indexOf('a:') === 0) { autreSerie(stable.slice(2), stable, emp); return; }
    var carte = e.savoir.parId.get(stable.slice(2));
    // La même carte, que le texte seul ou l'image ait tranché : un seul ajout.
    if (carte && e.bloque && e.bloque.slice(2) === stable.slice(2)) return;
    if (carte) ajouter(carte, stable, emp);
  }

  function ajouter(carte, cle, emp) {
    var e = etat;
    var rappels = KB.lecteur.rappels();
    var r = rappels && rappels.ajouter ? rappels.ajouter(carte) : 'indisponible';
    if (r === 'plein') {
      e.plein = true;
      e.enAttente = { carte: carte, cle: cle, sig: emp };
      e.ui.plein.hidden = false;
      e.ui.prise.hidden = true;
      poser('plein');
      texte(carte.name + ' attend : le lot est plein.');
      signaler('plein', { carte: carte.id });
      return;
    }
    if (r === 'indisponible') { texte('Ajout impossible sur cet écran.'); return; }
    e.bloque = cle;
    e.reference = emp;
    e.ecarts = 0;
    e.votes = [];
    e.ui.suggestion.hidden = true;
    e.serieSuggeree = 0;
    e.candidatRef = null;
    e.videDepuis = 0;
    montrerPrise(carte);
    poser('ajoutee');
    texte(carte.name + ' ajoutée. Retirez-la et montrez la carte suivante.');
    if (navigator.vibrate) { try { navigator.vibrate(35); } catch (x) { /* rien */ } }
    signaler('ajout', { carte: carte.id, numero: carte.number, nom: carte.name });
  }

  function montrerPrise(carte) {
    var e = etat, p = e.ui.prise;
    e.derniere = carte;
    p.querySelector('img').src = carte.image || '';
    p.querySelector('b').textContent = carte.name;
    p.querySelector('small').textContent = carte.number;
    p.hidden = false;
    var annuler = p.querySelector('.annuler');
    annuler.hidden = false;
    clearTimeout(e.minuteurAnnuler);
    e.minuteurAnnuler = setTimeout(function () { annuler.hidden = true; }, ANNULER_MS);
    e.ui.viseur.classList.remove('anime');
    void e.ui.viseur.offsetWidth;
    e.ui.viseur.classList.add('anime');
  }

  function autreSerie(identifiant, cle, emp) {
    var e = etat;
    e.bloque = cle;
    e.reference = emp;
    e.ecarts = 0;
    e.votes = [];
    poser('autre');
    var nomSerie = e.savoir.serie.name || 'la série affichée';
    texte(identifiant + ' n’est pas dans ' + nomSerie + '…');
    signaler('autre', { identifiant: identifiant });
    var deja = e.connues[identifiant];
    var p = deja ? Promise.resolve(deja) : KB.requete('/cards/identify?id=' + encodeURIComponent(identifiant)).then(function (r) {
      e.connues[identifiant] = r; return r;
    }, function () { return null; });
    p.then(function (r) {
      if (etat !== e || e.bloque !== cle) return;
      texte(r && r.series
        ? r.card.name + ' (' + identifiant + ') est dans « ' + r.series.name + ' ». Ouvrez cette série pour l’ajouter.'
        : identifiant + ' n’est dans aucune de vos séries.');
    });
  }

  function mettreEnPause() {
    var e = etat;
    e.enPause = true;
    arreterCamera();
    e.ui.pause.hidden = false;
    poser('pause');
    signaler('pause');
  }

  /* ───────── Ouvrir, fermer ───────── */
  function ouvrir(depuis) {
    if (etat) { fermer(); }
    var rappels = KB.lecteur.rappels();
    var champ = trouverChamp(depuis);
    if (!champ || !rappels) { KB.toast('La caméra s’ouvre depuis l’écran d’ajout.'); return; }
    styleDocument();
    var ui = construire();
    var savoir = connaissance();
    etat = {
      ui: ui, champ: champ, savoir: savoir, votes: [], bloque: null, reference: null, ecarts: 0,
      occupe: false, tour: 0, plein: false, enPause: false, connues: {},
      toileBande: document.createElement('canvas'), toileEmpreinte: document.createElement('canvas'),
      derniereLecture: Date.now(), cadrage: 'reference', zoom: null, candidatRef: null, videDepuis: 0
    };
    var s = savoir.serie;
    ui.serie.textContent = [s.name, s.code, savoir.langue].filter(Boolean).join(' · ');
    ui.fenetre.querySelector('.indice').textContent = exempleReference(savoir);
    changerCadrage(etat, lireRetenu(CLE_CADRAGE) || 'reference', false);
    ui.cadrages.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { if (etat && etat.cadrage !== b.dataset.cadrage) changerCadrage(etat, b.dataset.cadrage, true); });
    });
    brancherPincement(etat);
    champ.classList.add('kb-camera');
    champ.appendChild(ui.hote);
    etat.observateur = new MutationObserver(function () { rattacher(); });
    etat.observateur.observe(document.body, { childList: true, subtree: true });

    ui.$('.clavier').addEventListener('click', function () { fermer(true); });
    ui.$('.retour').addEventListener('click', function () { fermer(true); });
    ui.$('.reessayer').addEventListener('click', lancer);
    ui.$('.reprendre').addEventListener('click', function () { etat.enPause = false; etat.derniereLecture = Date.now(); lancer(); });
    ui.lampe.addEventListener('click', function () {
      var allumee = ui.lampe.getAttribute('aria-pressed') !== 'true';
      if (etat.piste) etat.piste.applyConstraints({ advanced: [{ torch: allumee }] }).then(function () {
        ui.lampe.setAttribute('aria-pressed', String(allumee));
      }, function () { ui.lampe.hidden = true; });
    });
    ui.$('.plus').addEventListener('click', function () {
      var c = etat.derniere, r = KB.lecteur.rappels();
      if (!c || !r) return;
      if (r.ajouter(c) === 'plein') return;
      montrerPrise(c);
      texte(c.name + ' : un exemplaire de plus.');
      signaler('ajout', { carte: c.id, numero: c.number, nom: c.name, plusUn: true });
    });
    ui.$('.annuler').addEventListener('click', function () {
      var c = etat.derniere, r = KB.lecteur.rappels();
      if (!c || !r || !r.retirer) return;
      r.retirer(c);
      ui.prise.hidden = true;
      // La carte reste bloquée tant qu'elle est devant l'objectif : sinon elle reviendrait aussitôt.
      texte(c.name + ' retirée du lot.');
      signaler('annule', { carte: c.id });
    });
    ui.$('.oui').addEventListener('click', function () {
      var c = etat.savoir.parId.get(ui.suggestion.dataset.id);
      ui.suggestion.hidden = true;
      etat.serieSuggeree = 0;
      if (!c) return;
      var vue = empreinte(etat);
      ajouter(c, (etat.cadrage === 'reference' ? 'r:' : 'c:') + c.id, vue.sig);
      signaler('suggestion-acceptee', { carte: c.id, numero: c.number });
    });
    ui.$('.plein-btn:not(.reessayer):not(.reprendre)').addEventListener('click', function () {
      var r = KB.lecteur.rappels();
      Promise.resolve(r && r.valider ? r.valider() : null).then(function () {
        if (!etat) return;
        var attente = etat.enAttente;
        etat.plein = false;
        etat.enAttente = null;
        etat.votes = [];
        ui.plein.hidden = true;
        signaler('valide');
        // Celle qui attendait est toujours devant l'objectif : elle ouvre le nouveau lot.
        if (attente) { ajouter(attente.carte, attente.cle, attente.sig); return; }
        poser('cherche');
        texte('Lot validé. Montrez la carte suivante.');
      });
    });
    document.addEventListener('visibilitychange', quandCache);
    ui.hote.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    lancer();
  }

  // En arrière-plan, la caméra s'arrête ; pas pendant son démarrage : la boîte
  // de permission d'Android peut elle-même masquer la page.
  function quandCache() { if (document.hidden && etat && etat.flux && !etat.enPause) mettreEnPause(); }

  /** Ferme le viseur ; rend true s'il était ouvert (pour le bouton retour d'Android). */
  function fermer(versClavier) {
    if (!etat) return false;
    var e = etat;
    arreterCamera();
    clearTimeout(e.minuteurAnnuler);
    e.observateur.disconnect();
    document.removeEventListener('visibilitychange', quandCache);
    etat = null;
    e.ui.hote.remove();
    e.champ.classList.remove('kb-camera');
    signaler('ferme');
    if (versClavier) {
      var champ = document.querySelector('[data-kb-champ] input');
      if (champ) champ.focus({ preventScroll: true });
    }
    return true;
  }

  window.KBLecteur = {
    ouvrir: ouvrir,
    // Retour d'Android, sortie de l'écran : le clavier ne s'ouvre pas tout seul.
    fermer: function () { return fermer(false); },
    actif: function () { return !!etat; },
    // Exposé pour les essais : la même analyse que pendant la lecture.
    analyser: function (texte) { var s = connaissance(); return analyser(texte, s); },
    // Ce que la caméra du téléphone offre vraiment (résolution, zoom) : pour les essais à distance.
    diagnostic: function () {
      if (!etat) return null;
      var p = etat.piste, v = etat.ui.video;
      var lire = function (f) { try { return p && p[f] ? p[f]() : null; } catch (x) { return null; } };
      return {
        cadrage: etat.cadrage, video: [v.videoWidth, v.videoHeight],
        zoom: etat.zoom && { materiel: etat.zoom.materiel, min: etat.zoom.min, max: etat.zoom.max, valeur: etat.zoom.valeur },
        reglages: lire('getSettings'), capacites: lire('getCapabilities')
      };
    },
    // La dernière image envoyée au moteur de lecture.
    apercu: function () { return etat && etat.toileBande.width ? etat.toileBande.toDataURL('image/png') : null; }
  };
})();
