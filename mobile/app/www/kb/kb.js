/* Kibôtos mobile — le noyau partagé par les sept thèmes.
 *
 * Un thème (`themes/<id>/`) est une maquette de `mobile/designs/`, branchée ici :
 * ce script lit la session, charge la série affichée depuis le serveur, remplit
 * `window.KIBOTOS` (la forme que lisaient les maquettes), puis charge `app.js`.
 * Les écritures passent par `KB.*` : ajouter un lot, un exemplaire, un favori.
 *
 * Deux façons de tourner, mêmes fichiers :
 *  - dans un navigateur, servi par Kibôtos sur `/mobile/` : même origine,
 *    session par cookie, comme l'application web ;
 *  - dans l'application native (Capacitor) : le serveur est à une autre
 *    adresse, choisie à la connexion, et la session passe par un jeton.
 *
 * Script classique, sans module ni compilation : comme les maquettes.
 */
(function () {
  'use strict';

  var VERSION = '2.8.0';
  // Le serveur proposé à l'application installée, tant qu'on n'en a pas choisi
  // un autre. Écrit par « npm run mobile:serveur -- <adresse> ».
  var SERVEUR_PAR_DEFAUT = 'https://kibotos.cephalosophie.com';

  /* ───────── Les thèmes : les sept maquettes ───────── */
  var THEMES = [
    { id: 'electrique', nom: 'Haute tension', matiere: 'Électrique', fond: '#0A0C0F', encre: '#EEF1F5', accent: '#FFD60A' },
    { id: 'plante', nom: 'L’herbier', matiere: 'Plante', fond: '#F4EDDB', encre: '#2F2418', accent: '#3E6837' },
    { id: 'mer', nom: 'Le grand large', matiere: 'Mer', fond: '#0B5A7E', encre: '#F3FBF9', accent: '#FF7A62' },
    { id: 'sable', nom: 'Les dunes', matiere: 'Sable', fond: '#F4ECDF', encre: '#2A1C12', accent: '#A8441D' },
    { id: 'feu', nom: 'La forge', matiere: 'Feu', fond: '#120C0A', encre: '#FBEEE2', accent: '#FF7A1F' },
    { id: 'craft', nom: 'L’atelier papier', matiere: 'Craft', fond: '#B48A5A', encre: '#221A14', accent: '#B0362B' },
    { id: 'arcade', nom: 'La borne', matiere: 'Arcade', fond: '#0C0A15', encre: '#F4F0FF', accent: '#FF5CCF' }
  ];
  var THEME_PAR_DEFAUT = 'mer';

  /* couvertures:début — généré par tools/couvertures.mjs depuis client/src/binderThemes.js */
  var BINDER_THEMES = [
    {"key":"classique","label":"Classique","from":"#4a3a22","to":"#1c160d","ink":"#fbf3e2","accent":"#f5b83d"},
    {"key":"ecarlate","label":"Écarlate","from":"#c22a33","to":"#6a0f18","ink":"#ffffff","accent":"#ffd36b"},
    {"key":"ocean","label":"Océan","from":"#1a63b8","to":"#0b2b5c","ink":"#ffffff","accent":"#8fdcff"},
    {"key":"foret","label":"Forêt","from":"#24724a","to":"#0e3520","ink":"#ffffff","accent":"#b9ef8c"},
    {"key":"soleil","label":"Soleil","from":"#f6c431","to":"#d98b0b","ink":"#2a1800","accent":"#5a3300","light":true},
    {"key":"amethyste","label":"Améthyste","from":"#7a3fbe","to":"#33135c","ink":"#ffffff","accent":"#f0c8ff"},
    {"key":"corail","label":"Corail","from":"#c24129","to":"#8a2026","ink":"#ffffff","accent":"#ffe7b8"},
    {"key":"glace","label":"Glace","from":"#cdeef7","to":"#82bfd8","ink":"#082c3b","accent":"#0b4a66","light":true},
    {"key":"nuit","label":"Nuit","from":"#252c50","to":"#090b18","ink":"#eef1ff","accent":"#a9b8ff"},
    {"key":"rose","label":"Rose","from":"#c43a74","to":"#7c1248","ink":"#ffffff","accent":"#ffe0ee"},
    {"key":"ardoise","label":"Ardoise","from":"#5a6372","to":"#262b33","ink":"#ffffff","accent":"#dfe6ef"},
    {"key":"cuivre","label":"Cuivre","from":"#a65c2c","to":"#57290f","ink":"#ffffff","accent":"#ffd8a6"},
    {"key":"bordeaux","label":"Bordeaux","from":"#7a1730","to":"#3d0814","ink":"#ffffff","accent":"#ffc9a8"},
    {"key":"lagon","label":"Lagon","from":"#0b6f73","to":"#063c45","ink":"#ffffff","accent":"#9ff3e6"},
    {"key":"menthe","label":"Menthe","from":"#c4f1de","to":"#86d8b8","ink":"#06372a","accent":"#0b5a44","light":true},
    {"key":"lavande","label":"Lavande","from":"#e2d9f7","to":"#ae9ddf","ink":"#24124a","accent":"#43307a","light":true},
    {"key":"or","label":"Or","from":"#f0d27a","to":"#c4972e","ink":"#2a1a00","accent":"#4a2e00","light":true,"matiere":true,"texture":"linear-gradient(160deg, rgba(255,255,255,0.30) 0%, transparent 28%, rgba(255,255,255,0.18) 52%, transparent 68%)"},
    {"key":"argent","label":"Argent","from":"#eceff3","to":"#aab2bd","ink":"#14181f","accent":"#2d3b4f","light":true,"matiere":true,"texture":"linear-gradient(160deg, rgba(255,255,255,0.30) 0%, transparent 28%, rgba(255,255,255,0.18) 52%, transparent 68%)"},
    {"key":"cuir","label":"Cuir","from":"#7a4a2a","to":"#3e2415","ink":"#fbeedd","accent":"#f1c27d","matiere":true,"texture":"repeating-linear-gradient(33deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 3px), repeating-linear-gradient(-57deg, rgba(255,255,255,0.07) 0 1px, transparent 1px 4px)"},
    {"key":"kraft","label":"Kraft","from":"#d2ae78","to":"#b48b52","ink":"#241505","accent":"#3f260b","light":true,"matiere":true,"texture":"repeating-linear-gradient(17deg, rgba(90,60,20,0.10) 0 1px, transparent 1px 4px), repeating-linear-gradient(-31deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 6px)"},
    {"key":"carbone","label":"Carbone","from":"#2e3239","to":"#121418","ink":"#f2f4f7","accent":"#7fd1ff","matiere":true,"texture":"repeating-linear-gradient(45deg, rgba(0,0,0,0.35) 0 2px, transparent 2px 4px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 4px)"},
    {"key":"holo","label":"Holographique","from":"#1b1840","to":"#0c1a33","ink":"#ffffff","accent":"#ffe27a","matiere":true,"texture":"linear-gradient(115deg, rgba(255,110,200,0.26), rgba(110,220,255,0.26) 35%, rgba(170,255,140,0.22) 60%, rgba(255,230,120,0.24) 85%)"},
    {"key":"denim","label":"Denim","from":"#3b5f8f","to":"#1f3557","ink":"#ffffff","accent":"#ffd27a","matiere":true,"texture":"repeating-linear-gradient(135deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 3px), repeating-linear-gradient(45deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 3px)"},
    {"key":"marbre","label":"Marbre","from":"#f2f0ec","to":"#d6d3cc","ink":"#1d1d22","accent":"#5b5140","light":true,"matiere":true,"texture":"linear-gradient(125deg, transparent 38%, rgba(120,120,130,0.20) 40%, transparent 43%), linear-gradient(35deg, transparent 60%, rgba(120,120,130,0.16) 62%, transparent 65%), linear-gradient(80deg, transparent 20%, rgba(120,120,130,0.12) 21.5%, transparent 23%)"}
  ];
  var COVER_GRAIN = "repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0 1px, transparent 1px 7px)";
  var COVER_LAYOUTS = [{"key":"classique","label":"Classique","hint":"Étiquette en bas, jauge dessous"},{"key":"bandeau","label":"Bandeau","hint":"Titre sur une bande en travers"},{"key":"tranche","label":"Tranche","hint":"Titre debout, comme sur un dos"},{"key":"centre","label":"Centrée","hint":"Grand pourcentage au milieu"}];
  var COVER_FIELDS = [{"key":"serie","label":"Nom de la série"},{"key":"code","label":"Code"},{"key":"pourcentage","label":"Pourcentage"},{"key":"cartes","label":"Cartes"},{"key":"fois","label":"Nombre de fois"},{"key":"valeur","label":"Valeur"}];
  var DEFAULT_SHOW = ["serie","code","pourcentage","cartes","fois"];
  /* couvertures:fin */
  function autoThemeKey(series) {
    var seed = String(series._id || series.setNumber || series.name || '');
    var h = 0;
    for (var i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    // Tirée des douze couleurs d'origine, comme sur le web : une série garde sa couleur automatique.
    return BINDER_THEMES[h % 12].key;
  }

  /* ───────── Environnement et mémoire locale ───────── */
  var CLE = { serveur: 'kb.serveur', jeton: 'kb.jeton', theme: 'kb.theme', serie: 'kb.serie.', niveau: 'kb.niveau.', accord: 'kb.lecteur.accord' };
  var natif = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());

  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, val) {
    try { if (val === null || val === undefined) localStorage.removeItem(cle); else localStorage.setItem(cle, val); } catch (e) { /* mode privé */ }
  }

  /* Racine de l'application, quelle que soit la page : index.html ou themes/<id>/index.html. */
  var script = document.currentScript;
  var RACINE = new URL('../', script ? script.src : location.href).href;

  function serveur() {
    if (!natif) return location.origin;
    return (lire(CLE.serveur) || SERVEUR_PAR_DEFAUT).replace(/\/+$/, '');
  }
  function normaliserServeur(saisie) {
    var s = String(saisie || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    try { var u = new URL(s); return u.origin; } catch (e) { return ''; }
  }

  function themeCourant() {
    var id = lire(CLE.theme);
    return THEMES.some(function (t) { return t.id === id; }) ? id : null;
  }
  function themeInfo(id) { return THEMES.find(function (t) { return t.id === id; }) || THEMES[0]; }
  function urlTheme(id, hash) { return RACINE + 'themes/' + id + '/index.html' + (hash || '#/accueil'); }

  /* ───────── API ───────── */
  var categorieActive = null;

  function requete(chemin, options) {
    options = options || {};
    var base = serveur();
    if (!base) return Promise.reject(erreur('Aucun serveur choisi', 0));
    var entetes = { Accept: 'application/json' };
    if (options.corps !== undefined) entetes['Content-Type'] = 'application/json';
    var jeton = lire(CLE.jeton);
    if (natif && jeton) entetes.Authorization = 'Bearer ' + jeton;
    if (categorieActive && !options.toutes) entetes['X-Kibotos-Category'] = categorieActive;
    return fetch(base + '/api/v1' + chemin, {
      method: options.methode || 'GET',
      headers: entetes,
      body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined,
      credentials: natif ? 'omit' : 'same-origin',
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw Object.assign(erreur(data.error || ('Erreur ' + res.status), res.status), { code: data.code });
        return data;
      });
    }, function () {
      throw erreur(natif ? 'Serveur injoignable : vérifiez son adresse et votre réseau' : 'Serveur injoignable', 0);
    });
  }
  function erreur(message, statut) { var e = new Error(message); e.statut = statut; return e; }

  /* ───────── Formats ───────── */
  var fmtNb = new Intl.NumberFormat('fr-FR');
  var fmtEur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function eur(n) { return fmtEur.format(n || 0) + ' €'; }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[m];
    });
  }
  function aujourdhui() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ───────── Session ───────── */
  var utilisateur = null;

  function connecter(identifiant, motDePasse) {
    var corps = { username: identifiant, password: motDePasse };
    if (natif) corps.client = 'mobile';
    return requete('/auth/login', { methode: 'POST', corps: corps }).then(function (r) {
      if (natif) ecrire(CLE.jeton, r.token);
      utilisateur = r.user;
      categorieActive = r.user.activeCategoryId || null;
      return r.user;
    });
  }
  function inscrire(champs) {
    var corps = Object.assign({}, champs);
    if (natif) corps.client = 'mobile';
    return requete('/auth/register', { methode: 'POST', corps: corps }).then(function (r) {
      if (natif) ecrire(CLE.jeton, r.token);
      utilisateur = r.user;
      return r.user;
    });
  }
  function moi() {
    return requete('/auth/me').then(function (r) {
      utilisateur = r.user;
      categorieActive = r.user.activeCategoryId || null;
      return r.user;
    });
  }
  function deconnecter() {
    return Promise.all([requete('/auth/logout', { methode: 'POST' }).catch(function () { /* déjà fermée */ }), oublierCarnet()]).then(function () {
      ecrire(CLE.jeton, null);
      location.replace(RACINE + 'index.html');
    });
  }
  /** Le compte n'existe plus : rien de lui ne reste sur ce téléphone. Le thème et les sons sont à l'appareil. */
  function oublierSession() {
    try {
      Object.keys(localStorage).forEach(function (cle) {
        if (cle === CLE.jeton || cle === CLE.accord || [CLE.serie, CLE.niveau, 'kb.vus.'].some(function (debut) { return cle.indexOf(debut) === 0; })) localStorage.removeItem(cle);
      });
      sessionStorage.clear();
    } catch (e) { /* mode privé */ }
    return oublierCarnet().then(function () { location.replace(RACINE + 'index.html'); });
  }
  /** Le carnet gardé pour les salons (kb/carnet/monde.js) s'en va avec la session. */
  function oublierCarnet() {
    if (!lire('kb.carnet') && !window.KBMonde) return Promise.resolve();
    return chargerPartie('carnet/monde', '').then(function () { return window.KBMonde.oublier(); }).catch(function () { /* rien de gardé */ });
  }
  function mettreAJourCompte(champs) {
    return requete('/auth/me', { methode: 'PATCH', corps: champs }).then(function (r) {
      utilisateur = r.user;
      categorieActive = r.user.activeCategoryId || null;
      return r.user;
    });
  }

  /* ───────── Parties chargées au premier usage (kb/<nom>.js) ───────── */
  var chargements = {};
  function chargerPartie(nom, message) {
    if (!chargements[nom]) {
      chargements[nom] = new Promise(function (ok, ko) {
        var s = document.createElement('script');
        s.src = RACINE + 'kb/' + nom + '.js';
        s.async = false; // exécutées dans l'ordre demandé : une partie s'appuie sur la précédente
        s.onload = ok;
        s.onerror = function () { chargements[nom] = null; ko(erreur(message, 0)); };
        document.head.appendChild(s);
      });
    }
    return chargements[nom];
  }

  /* ───────── Données d'un thème ───────── */
  var image = { manquante: RACINE + 'kb/sans-visuel.svg' };

  function urlImage(chemin) {
    if (!chemin) return image.manquante;
    return serveur() + '/' + String(chemin).replace(/^\/+/, '');
  }

  function versSerie(s) {
    var st = s.stats || {};
    return {
      id: String(s._id),
      code: s.code || s.setNumber,
      setNumber: s.setNumber,
      name: s.name,
      alias: s.alias || null,
      theme: s.theme || autoThemeKey(s),
      themeChoisi: s.theme || null,
      covers: s.covers || {},
      runLabels: s.runLabels || {},
      booster: s.booster || { size: BOOSTER_MAX, countRepeats: false },
      runs: s.runs || 1,
      total: s.totalCards || 0,
      owned: st.ownedDistinct || 0,
      ownedQty: st.ownedQty || 0,
      valueEur: st.valueEur || 0,
      // Le classeur tel qu'il est sur l'étagère, le même que sur le web ; un par fois quand on les a réglés à part.
      binder: binderAuNiveau(s, 1),
      binders: s.binders || {},
      accueil: s.accueil || null,
      levels: st.levels || [],
      // Set principal, master set, master ultra set, et celui que le collectionneur poursuit.
      buts: s.goals || [],
      but: s.goal || null,
      // Les classeurs (niveaux) marqués d'un cœur.
      favoris: (s.starred || []).slice(),
      demo: false
    };
  }

  /* ───────── Classeurs : un par série, ou un par niveau ─────────
     Mêmes règles que client/src/binderThemes.js : le classeur 1 porte la
     couleur de la série ; un classeur sans couverture choisie prend une
     couleur cinq crans plus loin que la série, parmi les douze d'origine. */
  var BOOSTER_MAX = 50;
  var MAX_NIVEAUX = 20;
  /** Une couverture de la liste, ou une couleur libre relevée sur le vrai classeur (« #c0392b »). */
  function couvertureParCle(cle) {
    if (cle && cle[0] === '#') return window.KBRegles && window.KBRegles.isFreeColor(cle) ? window.KBRegles.freeCover(cle) : null;
    return BINDER_THEMES.find(function (t) { return t.key === cle; }) || null;
  }
  /** Le classeur n d'une série : le sien, sinon semblable au premier (binderAtLevel, côté serveur). */
  function binderAuNiveau(s, n) {
    var sien = n > 1 ? (s.binders || {})[n] : null;
    var b = Object.assign({ rows: 3, cols: 3, transparent: false }, sien || s.binder);
    if (n > 1) { delete b.printings; if (!sien) delete b.place; }
    return b;
  }
  function couvertureDe(s, n) {
    var base = s.theme || autoThemeKey(s);
    if (n <= 1) return base;
    var c = (s.covers || {})[n];
    if (c && c.theme && couvertureParCle(c.theme)) return c.theme;
    var i = -1;
    for (var k = 0; k < 12; k += 1) if (BINDER_THEMES[k].key === base) i = k;
    return BINDER_THEMES[(Math.max(0, i) + (n - 1) * 5) % 12].key;
  }
  function titreDe(s, n) {
    var c = (s.covers || {})[n] || {};
    var labels = s.runLabels || {};
    return c.title || labels[n] || (n === 1 ? s.alias : null) || s.name;
  }
  /** Le fond complet d'une couverture : grain, matière, dégradé. */
  function fondCouverture(t) {
    return [COVER_GRAIN, t.texture, 'linear-gradient(150deg,' + t.from + ',' + t.to + ')'].filter(Boolean).join(',');
  }
  function niveauDe(s, n) {
    var l = (s.levels || []).find(function (x) { return x.level === n; });
    return l || { owned: 0, valueEur: 0 };
  }
  /** Où en est le classeur n d'une série, pour l'objectif poursuivi (ou la série entière). */
  function avancement(s, n) {
    var but = s.but && (s.buts || []).find(function (g) { return g.key === s.but; });
    if (!but) return { owned: niveauDe(s, n).owned, total: s.total, but: null };
    var l = (but.levels || []).find(function (x) { return x.level === n; });
    return { owned: l ? l.owned : 0, total: l ? l.total : n > 1 ? but.cards : but.total, but: but };
  }

  /**
   * Les deux étagères que les thèmes dessinent : « Mes séries » (deplies =
   * false), un classeur par série, marqué ×N quand on la fait plusieurs fois ;
   * « Mes classeurs » (deplies = true), un par niveau, chacun à sa couverture.
   * Chaque entrée garde les champs d'une série (name, code, owned, total…) et
   * ajoute : cle, niveau, theme, couverture, matiere, fond, titre, sous,
   * serieNom, fois, voir, courant (ce que le thème affiche déjà), kb (le code
   * à poser en data-kb pour l'ouvrir, null pour le classeur courant), favori,
   * objectif, pct (l'avancement, pour l'objectif poursuivi) et ouvert (quand on
   * l'a affiché pour la dernière fois sur ce téléphone).
   */
  function construireClasseurs(series, courante, niveauVu, deplies) {
    var liste = [], vus = classeursVus();
    series.forEach(function (s) {
      var runs = Math.max(1, s.runs || 1);
      var niveaux = deplies ? Array.from({ length: runs }, function (_, i) { return i + 1; }) : [1];
      niveaux.forEach(function (n) {
        var c = (s.covers || {})[n] || {};
        var t = couvertureParCle(couvertureDe(s, n)) || BINDER_THEMES[0];
        var titre = titreDe(s, n);
        var voir = {};
        (c.show || DEFAULT_SHOW).forEach(function (k) { voir[k] = true; });
        var estCourante = s.id === courante.id;
        var courant = estCourante && (deplies ? n === niveauVu : niveauVu === 1);
        var lv = deplies ? niveauDe(s, n) : null;
        var av = avancement(s, n);
        liste.push(Object.assign({}, s, {
          cle: s.id + ':' + n,
          niveau: deplies ? n : null,
          theme: t.key,
          couverture: t,
          matiere: t.texture || 'none',
          fond: fondCouverture(t),
          name: titre,
          titre: titre,
          // Deux classeurs d'une série portent le même titre par défaut : le sous-titre les distingue.
          sous: deplies && runs > 1
            ? (titre !== s.name && voir.serie ? s.name + ' · ' : '') + 'Classeur ' + n + ' sur ' + runs
            : (voir.serie && titre !== s.name ? s.name : null),
          serieNom: s.name,
          alias: null,
          // L'étagère suit l'objectif poursuivi : 97 sur 228 pour un master set, reverses comprises.
          owned: av.owned,
          total: av.total,
          pct: av.total ? Math.floor(av.owned / av.total * 100) : 0,
          objectif: av.but ? { cle: av.but.key, nom: av.but.name, court: av.but.short } : null,
          favori: s.favoris.indexOf(n) >= 0,
          ouvert: vus[s.id + ':' + n] || 0,
          // Un classeur tient un exemplaire par pochette.
          ownedQty: lv ? lv.owned : s.ownedQty,
          valueEur: lv ? lv.valueEur : s.valueEur,
          fois: !voir.fois ? '' : deplies ? (runs > 1 ? n + '/' + runs : '') : (runs > 1 ? '×' + runs : ''),
          voir: voir,
          courant: courant,
          kb: courant ? null : (deplies || (estCourante && niveauVu > 1) ? 'classeur:' + s.id + ':' + n : 'serie:' + s.id)
        }));
      });
    });
    return liste;
  }

  /* ───────── La bibliothèque : « Mes classeurs » et « Mes séries » ─────────
     Le noyau filtre, cherche, trie et retient ; chaque thème dessine ses livres. Les deux
     étagères se règlent ensemble ; `quoi` dit laquelle on montre : 'classeurs' (un livre par
     fois, par défaut) ou 'series' (un par série). */
  function cleVus() { return 'kb.vus.' + (utilisateur ? utilisateur._id : ''); }
  function classeursVus() { try { return JSON.parse(lire(cleVus())) || {}; } catch (e) { return {}; } }
  function noterVu(id, n) {
    var v = classeursVus();
    v[id + ':' + n] = Date.now();
    ecrire(cleVus(), JSON.stringify(v));
  }
  function sansAccent(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  var FILTRES = [
    { cle: 'tous', nom: 'Tous', garde: function () { return true; }, vide: 'Aucun classeur pour l’instant.' },
    { cle: 'favoris', nom: 'Favoris', garde: function (c) { return c.favori; }, vide: 'Aucun favori : touchez le cœur d’un classeur.' },
    { cle: 'encours', nom: 'En cours', garde: function (c) { return c.owned > 0 && c.owned < c.total; }, vide: 'Aucun classeur en cours.' },
    { cle: 'complets', nom: 'Complets', garde: function (c) { return c.total > 0 && c.owned >= c.total; }, vide: 'Aucun classeur complet pour l’instant.' },
    { cle: 'vides', nom: 'À commencer', garde: function (c) { return !c.owned; }, vide: 'Tous vos classeurs sont commencés.' }
  ];
  var TRIS = [
    { cle: 'recents', nom: 'Récents', ordre: function (a, b) { return b.ouvert - a.ouvert; } },
    { cle: 'avancement', nom: 'Avancement', ordre: function (a, b) { return b.owned / (b.total || 1) - a.owned / (a.total || 1); } },
    { cle: 'nom', nom: 'De A à Z', ordre: function (a, b) { return a.titre.localeCompare(b.titre, 'fr', { numeric: true }); } },
    { cle: 'valeur', nom: 'Valeur', ordre: function (a, b) { return b.valueEur - a.valueEur; } }
  ];
  var CLE_BIBLIO = 'kb.biblio';
  var biblio = null, surBiblio = [];
  function etatBiblio() {
    if (biblio) return biblio;
    try { biblio = JSON.parse(lire(CLE_BIBLIO)) || {}; } catch (e) { biblio = {}; }
    if (!FILTRES.some(function (f) { return f.cle === biblio.filtre; })) biblio.filtre = 'tous';
    if (!TRIS.some(function (t) { return t.cle === biblio.tri; })) biblio.tri = 'recents';
    biblio.q = '';
    return biblio;
  }
  /* Un rayon se parcourt du doigt : au-delà, on ne fait que défiler, et le téléphone saccade. Le mur montre tout. */
  var RAYON_MAX = 60;
  function filtreBiblio(cle) { return FILTRES.find(function (f) { return f.cle === cle; }) || FILTRES[0]; }
  function repondBiblio(c, q) {
    var texte = sansAccent([c.titre, c.serieNom, c.code, c.setNumber].join(' '));
    return sansAccent(q).split(/\s+/).every(function (m) { return texte.indexOf(m) >= 0; });
  }
  function mesLivres(quoi) { var K = window.KIBOTOS; return (K && (quoi === 'series' ? K.mesSeries : K.mesClasseurs)) || []; }
  var bibliotheque = {
    /** { filtre, tri, q } : le filtre et le tri sont retenus d'une fois sur l'autre, pas la recherche. */
    etat: function () { var e = etatBiblio(); return { filtre: e.filtre, tri: e.tri, q: e.q }; },
    /** Les filtres utiles, avec leur compte : [{ cle, nom, n, actif }]. « Favoris » est toujours là. */
    filtres: function (quoi) {
      var e = etatBiblio(), livres = mesLivres(quoi);
      return FILTRES.map(function (f) {
        return { cle: f.cle, nom: f.nom, n: livres.filter(f.garde).length, actif: f.cle === e.filtre };
      }).filter(function (f) { return f.n || f.actif || f.cle === 'favoris'; });
    },
    tris: function () { var e = etatBiblio(); return TRIS.map(function (t) { return { cle: t.cle, nom: t.nom, actif: t.cle === e.tri }; }); },
    /** regler({ filtre, tri, q }) : ce qu'on ne donne pas ne change pas. Rend la liste. */
    regler: function (choix, quoi) {
      Object.assign(etatBiblio(), choix || {});
      ecrire(CLE_BIBLIO, JSON.stringify({ filtre: biblio.filtre, tri: biblio.tri }));
      return bibliotheque.liste(quoi);
    },
    /** Toute l'étagère, à jour, sans filtre ni limite. */
    tous: function (quoi) {
      if (serieAffichee()) majEtageres(serieAffichee());
      return mesLivres(quoi);
    },
    garde: function (cle) { return filtreBiblio(cle).garde; },
    repond: repondBiblio,
    videDe: function (cle) { return filtreBiblio(cle).vide; },
    /**
     * Les livres à montrer (entrées de KIBOTOS.mesClasseurs ou mesSeries), favoris en tête, dans l'ordre
     * choisi : les soixante premiers. Les autres se retrouvent par la recherche, ou sur le mur.
     */
    liste: function (quoi) {
      bibliotheque.tous(quoi);
      // Un seul livre : les thèmes n'offrent plus de filtre, celui d'avant le cacherait sans recours.
      if (mesLivres(quoi).length < 2) Object.assign(etatBiblio(), { filtre: 'tous', q: '' });
      var e = etatBiblio(), garde = filtreBiblio(e.filtre).garde;
      var ordre = TRIS.find(function (t) { return t.cle === e.tri; }).ordre;
      var gardes = mesLivres(quoi).filter(garde).filter(function (c) { return repondBiblio(c, e.q); })
        .sort(function (a, b) { return (b.favori - a.favori) || ordre(a, b); });
      bibliotheque.caches = Math.max(0, gardes.length - RAYON_MAX);
      return gardes.slice(0, RAYON_MAX);
    },
    /** Combien de livres la dernière liste a laissés au mur. */
    caches: 0,
    /** La phrase à montrer quand la liste est vide. */
    vide: function () {
      var e = etatBiblio();
      return e.q ? 'Aucun classeur pour « ' + e.q + ' ».' : filtreBiblio(e.filtre).vide;
    },
    /** Marque un classeur (sa cle « <série>:<niveau> »), ou retire son cœur. data-kb="favori:<cle>" le fait seul. */
    favori: function (cle) {
      var p = String(cle).split(':'), n = Number(p[1]) || 1;
      var s = ((window.KIBOTOS && window.KIBOTOS.series) || []).find(function (x) { return x.id === p[0]; });
      if (!s) return false;
      var oui = s.favoris.indexOf(n) < 0;
      s.favoris = oui ? s.favoris.concat(n) : s.favoris.filter(function (x) { return x !== n; });
      window.KIBOTOS.mesSeries.concat(window.KIBOTOS.mesClasseurs).forEach(function (c) { if (c.cle === cle) c.favori = oui; });
      [].forEach.call(document.querySelectorAll('[data-kb="favori:' + cle + '"]'), function (b) { b.setAttribute('aria-pressed', String(oui)); });
      sons.jouer(oui ? 'ajout' : 'ecran');
      requete('/series/' + s.id, { methode: 'PATCH', corps: { starred: s.favoris } }).catch(echec);
      surBiblio.forEach(function (fn) { fn(cle, oui); });
      return oui;
    },
    /** fn(cle, favori), après chaque cœur posé ou retiré. */
    quandChange: function (fn) { surBiblio.push(fn); }
  };

  /**
   * Un rayon de livres qui défile à l'horizontale. Le thème donne un conteneur défilant dont
   * chaque enfant [data-kb-livre="<cle>"] occupe une largeur FIXE ; le noyau écrit sur chacun,
   * image par image, sa distance au centre :
   *   --d : …-2, -1, 0, 1, 2… en largeurs de livre (0 = au centre, continue pendant le geste)
   *   --a : la même en valeur absolue, bornée à 1 (0 au centre, 1 dès le voisin)
   * et la classe est-centre sur celui du milieu. Tout l'effet s'écrit alors en CSS, avec des
   * transform : jamais une largeur, qui déplacerait le défilement lui-même.
   * Toucher un livre de côté l'amène au centre ; toucher celui du centre suit son data-kb.
   * options : { centre(cle, element) } quand le livre du milieu change ; { memoire } si deux
   * rayons doivent retenir chacun leur place. Rend { aller, maj, estCentre }.
   */
  var MARGE_RAYON = 8;
  function rayon(conteneur, options) {
    options = options || {};
    var livres = [], mesures = [], courant = -1, attente = false, bouge = false, repos = null, largeur = 0, cle = 'kb.rayon' + (options.memoire ? '.' + options.memoire : '');
    // offsetLeft se mesure depuis l'ancêtre positionné : ce doit être le rayon.
    if (getComputedStyle(conteneur).position === 'static') conteneur.style.position = 'relative';
    var doux = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    function mesurer() {
      livres = [].slice.call(conteneur.querySelectorAll('[data-kb-livre]'));
      mesures = livres.map(function (l) { l.kbRayon = outils; return { x: l.offsetLeft + l.offsetWidth / 2, l: l.offsetWidth }; });
    }
    function peindre() {
      attente = false;
      if (!livres.length || !conteneur.isConnected) return;
      var milieu = conteneur.scrollLeft + conteneur.clientWidth / 2, proche = 0, ecart = Infinity;
      mesures.forEach(function (m, i) { var e = Math.abs(m.x - milieu); if (e < ecart) { ecart = e; proche = i; } });
      // Mille classeurs : seuls ceux qui se voient, et ceux qui viennent de sortir, sont repeints.
      var de = Math.max(0, Math.min(proche, Math.max(0, courant)) - MARGE_RAYON), a = Math.min(livres.length - 1, Math.max(proche, courant) + MARGE_RAYON);
      if (courant < 0) { de = 0; a = livres.length - 1; }
      for (var i = de; i <= a; i += 1) {
        var d = Math.max(-MARGE_RAYON, Math.min(MARGE_RAYON, (mesures[i].x - milieu) / (mesures[i].l || 1)));
        livres[i].style.setProperty('--d', d.toFixed(3));
        livres[i].style.setProperty('--a', Math.min(1, Math.abs(d)).toFixed(3));
      }
      if (proche === courant) return;
      if (livres[courant]) livres[courant].classList.remove('est-centre');
      var premier = courant < 0;
      courant = proche;
      livres[proche].classList.add('est-centre');
      try { sessionStorage.setItem(cle, livres[proche].getAttribute('data-kb-livre')); } catch (e) { /* sans mémoire */ }
      // Un cran sous le doigt, sans bruit.
      if (!premier && bouge) sons.secouer(5);
      if (options.centre) options.centre(livres[proche].getAttribute('data-kb-livre'), livres[proche]);
    }
    function demander() { if (!attente) { attente = true; requestAnimationFrame(peindre); } }
    function placer(i, comment) {
      if (!mesures[i]) return;
      conteneur.scrollTo({ left: mesures[i].x - conteneur.clientWidth / 2, behavior: comment || doux });
    }
    /** Après le dernier livre, ceux que le rayon ne montre pas : dans sa marge, donc sans déplacer personne. */
    function suite() {
      var b = conteneur.querySelector('.kb-suite'), fin = mesures[mesures.length - 1];
      if (b) b.remove();
      if (!fin || !bibliotheque.caches) return;
      b = el('<button type="button" class="kb-suite" data-kb="tous-les-classeurs" aria-label="Voir tous les classeurs : encore ' + bibliotheque.caches + '" style="position:absolute;z-index:3;top:50%;left:' + (fin.x + fin.l / 2 + 10) + 'px;' +
        'width:76px;height:76px;margin-top:-38px;border:0;border-radius:50%;background:#14161de6;color:#fff;font:700 13px/1.15 system-ui,sans-serif"><b style="display:block;font-size:17px">+' + fmtNb.format(bibliotheque.caches) + '</b>Tout voir</button>');
      conteneur.appendChild(b);
    }
    var outils = {
      /** Amène un livre au centre : son élément, sa cle, ou +1 / -1 pour le voisin. */
      aller: function (qui, comment) {
        var i = typeof qui === 'number' ? courant + qui : livres.findIndex(function (l) { return l === qui || l.getAttribute('data-kb-livre') === qui; });
        placer(Math.max(0, Math.min(livres.length - 1, i)), comment);
      },
      estCentre: function (l) { return livres[courant] === l; },
      /** Après avoir redessiné les livres : on reprend celui d'avant, sinon le classeur affiché, sinon le premier. */
      maj: function () {
        var avant = null, K = window.KIBOTOS;
        try { avant = sessionStorage.getItem(cle); } catch (e) { /* sans mémoire */ }
        courant = -1;
        mesurer();
        suite();
        var chercher = function (k) { return livres.findIndex(function (l) { return l.getAttribute('data-kb-livre') === k; }); };
        var i = chercher(avant);
        if (i < 0 && K) i = chercher(K.currentSeriesId + ':' + K.niveau);
        placer(Math.max(0, i), 'auto');
        peindre();
      }
    };
    conteneur.addEventListener('scroll', function () { demander(); }, { passive: true });
    // Un cran se sent sous le doigt, pas quand le rayon se place tout seul.
    // Rien ne reste accroché à la fenêtre : les thèmes redessinent l'étagère à chaque visite.
    var relacher = function () { clearTimeout(repos); repos = setTimeout(function () { bouge = false; }, 1500); };
    conteneur.addEventListener('pointerdown', function () {
      bouge = true; clearTimeout(repos);
      window.addEventListener('pointerup', relacher, { passive: true, once: true });
    }, { passive: true });
    conteneur.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      outils.aller(e.key === 'ArrowRight' ? 1 : -1);
    });
    conteneur.addEventListener('focusin', function (e) {
      var l = e.target.closest('[data-kb-livre]');
      // Au clavier seulement : au doigt, le toucher décide lui-même (voir le gestionnaire de data-kb).
      if (l && !bouge && !outils.estCentre(l)) outils.aller(l, 'auto');
    });
    if (window.ResizeObserver) {
      new ResizeObserver(function (tailles, observateur) {
        if (!conteneur.isConnected) { observateur.disconnect(); return; }
        // La largeur seule : le clavier du téléphone change la hauteur, pas la place des livres.
        if (!conteneur.clientWidth || conteneur.clientWidth === largeur) return;
        largeur = conteneur.clientWidth;
        outils.maj();
      }).observe(conteneur);
    } else outils.maj();
    return outils;
  }

  /* ───────── Objectifs : set principal, master set, master ultra set ─────────
     Le serveur dit quelles cartes et quels tirages chacun demande (modules/series/domain/goals.js) ;
     le noyau en refait le compte ici, sur les cartes déjà chargées : l'écran répond tout de
     suite, sans réseau, et reste juste après un ajout. Mêmes règles : un exemplaire dont on
     n'a rien dit vaut le premier tirage de la carte ; les tirages ne se comptent que dans le
     classeur 1. Les thèmes ne lisent que KB.objectifs. */
  var SERIE_ENTIERE = { key: null, name: 'Toute la série', short: 'Série', note: 'Chaque carte compte une fois' };
  var surObjectif = [];

  /** Ce que j'ai de chaque tirage, pour `q` exemplaires : le surplus va au premier tirage. */
  function tiragesTenus(c, q) {
    var tenus = {}, reste = q, premier = c.versions && c.versions[0];
    (c.versions || []).slice().reverse().forEach(function (v) {
      var n = Math.min(reste, (c.tirages || {})[v] || 0);
      if (n) tenus[v] = n;
      reste -= n;
    });
    if (reste > 0 && premier) tenus[premier] = (tenus[premier] || 0) + reste;
    return tenus;
  }
  /** La réponse du serveur après une écriture : chaque exemplaire y porte son tirage. */
  function relireTirages(c, item) {
    if (!item || !item.copies || !c.versions || !c.versions.length) return;
    c.tirages = {};
    item.copies.forEach(function (x) { var v = x.version || c.versions[0]; c.tirages[v] = (c.tirages[v] || 0) + 1; });
  }
  /** Les tirages qu'un objectif demande d'une carte ; null si elle n'en fait pas partie, [] si un seul exemplaire suffit. */
  function demande(c, cle) {
    if (!cle) return [];
    var b = (c.buts || []).find(function (g) { return g.k === cle; });
    return b ? (b.v || []) : null;
  }
  function tiragesManquants(c, cle) {
    var K = window.KIBOTOS, v = demande(c, cle);
    // Une reverse qui a sa pochette (c.tirage, kb/classeur.js) est complète dès qu'on l'a.
    if (!v || v.length < 2 || c.tirage || !(c.qty > 0) || (K && K.niveau > 1)) return [];
    var tenus = tiragesTenus(c, c.qty);
    return v.filter(function (x) { return !tenus[x]; });
  }
  function serieAffichee() { var K = window.KIBOTOS; return K && K.series && K.series[0]; }

  function compterObjectif(but) {
    var K = window.KIBOTOS, r = { cartes: 0, total: 0, owned: 0 };
    K.cards.forEach(function (c) {
      var v = demande(c, but.key);
      if (!v) return;
      var n = v.length > 1 && !(K.niveau > 1) ? v.length : 1;
      r.cartes += 1;
      r.total += n;
      if (c.qty > 0) r.owned += n > 1 ? n - tiragesManquants(c, but.key).length : 1;
    });
    return {
      cle: but.key, nom: but.name, court: but.short, note: but.note || null,
      cartes: r.cartes, total: r.total, owned: r.owned, manque: r.total - r.owned,
      pct: r.total ? Math.round(r.owned / r.total * 1000) / 10 : 0,
      actif: (serieAffichee().but || null) === but.key
    };
  }

  var rangees = null, rangeesDe = null;
  var objectifs = {
    /** Les objectifs de la série affichée, « Toute la série » en tête ; [] si l'administration n'en a pas donné. */
    liste: function () {
      var s = serieAffichee();
      return s && s.buts.length ? [SERIE_ENTIERE].concat(s.buts).map(compterObjectif) : [];
    },
    /** Celui qu'on poursuit : { cle, nom, court, note, cartes, total, owned, manque, pct }. cle null = toute la série. */
    actif: function () {
      var s = serieAffichee();
      return compterObjectif((s.but && s.buts.find(function (g) { return g.key === s.but; })) || SERIE_ENTIERE);
    },
    /** Les cartes du classeur, dans l'ordre des pochettes : toutes, ou celles de l'objectif. */
    cartes: function () {
      var K = window.KIBOTOS, but = serieAffichee().but || null;
      if (!rangees || rangeesDe !== K.cards || rangees.but !== but) {
        rangees = { but: but, cartes: but ? K.cards.filter(function (c) { return demande(c, but); }) : K.cards };
        rangeesDe = K.cards;
      }
      return rangees.cartes;
    },
    /** La page du classeur où se trouve une carte ; null si l'objectif ne la demande pas. */
    page: function (index) {
      var p = KB.classeur.place(index);
      return p && p.page;
    },
    /** La carte d'après (sens 1) ou d'avant (-1) : dans l'objectif si elle en fait partie, sinon dans la série ; null au bout. */
    voisine: function (ref, sens) {
      var c = carte(ref), liste = objectifs.cartes(), i = liste.indexOf(c);
      if (i < 0) { liste = window.KIBOTOS.cards; i = liste.indexOf(c); }
      return i < 0 ? null : liste[i + sens] || null;
    },
    /** Les tirages qui manquent à une carte qu'on a déjà : ['Reverse'], ou []. */
    manque: function (ref) { var c = carte(ref); return c ? tiragesManquants(c, serieAffichee().but || null) : []; },
    /** Reste-t-il quelque chose à trouver sur cette carte, pour l'objectif poursuivi ? */
    aTrouver: function (ref) {
      var c = carte(ref), but = serieAffichee().but || null;
      return !!c && !!demande(c, but) && (!(c.qty > 0) || tiragesManquants(c, but).length > 0);
    },
    /** Les tirages d'une carte et combien j'en ai : [{ nom, n, manque }] ; [] si elle n'en a qu'un. */
    tirages: function (ref) {
      var c = carte(ref);
      if (!c || (c.versions || []).length < 2) return [];
      var tenus = tiragesTenus(c, Math.max(c.qtyTotale || 0, c.qty || 0)), manquants = objectifs.manque(c);
      return c.versions.map(function (v) { return { nom: v, n: tenus[v] || 0, manque: manquants.indexOf(v) >= 0 }; });
    },
    /** Combien peuvent partir, tous classeurs garnis : la règle du carnet d'échange. Pour une pochette
        à part (c.tirage), ceux de ce tirage. */
    enTrop: function (c) {
      var s = serieAffichee(), v = demande(c, s.but || null), vraie = carte(c.index), tenus = {};
      var q = vraie.qtyTotale === undefined ? vraie.qty : vraie.qtyTotale;
      if ((c.versions || []).length > 1) { var t = tiragesTenus(vraie, q); c.versions.forEach(function (x) { if (t[x]) tenus[x] = t[x]; }); }
      var r = window.KBRegles.tradeNeeds({ quantity: q, held: tenus, runs: s.runs || 1, asked: v || [], inGoal: !!v });
      return c.tirage ? r.spares[c.tirage] || 0 : r.spare;
    },
    /** Poursuivre un autre objectif (null : toute la série). L'écran se redessine aussitôt. */
    choisir: function (cle) {
      var s = serieAffichee(), avant = pageAffichee();
      cle = cle || null;
      if (!s || (s.but || null) === cle) return;
      s.but = cle;
      majEtageres(s);
      sons.jouer('ecran');
      var envoi = requete('/series/' + s.id, { methode: 'PATCH', corps: { goal: cle } }).catch(echec);
      redessiner('objectif', avant, envoi);
    },
    /**
     * Un thème donne ici sa façon de se redessiner : fn({ raison: 'objectif' | 'tirage', page }).
     * `page` est la page du classeur qui montre encore la carte qu'on regardait. Sans fonction,
     * le noyau recharge le thème.
     */
    quandChange: function (fn) { surObjectif.push(fn); }
  };
  /** La première carte de la page de classeur affichée, pour ne pas perdre sa place. */
  function pageAffichee() {
    var m = location.hash.match(/^#\/classeur\/(\d+)/);
    return (m && KB.classeur.cartes(Math.min(KB.classeur.pages(), Number(m[1])))[0]) || null;
  }
  function redessiner(raison, carteVue, envoi) {
    if (!surObjectif.length) { envoi.then(function () { location.reload(); }); return; }
    var page = 1;
    if (carteVue) {
      var liste = objectifs.cartes(), i = liste.findIndex(function (c) { return c.index >= carteVue.index; });
      page = objectifs.page(liste.length ? liste[i < 0 ? liste.length - 1 : i].index : 0) || 1;
    }
    surObjectif.forEach(function (fn) { fn({ raison: raison, page: page }); });
  }
  /** Les étagères gardent leurs objets : seuls les chiffres de la série affichée changent. */
  function majEtageres(s) {
    var K = window.KIBOTOS, frais = construireClasseurs([s], s, K.niveau, false).concat(construireClasseurs([s], s, K.niveau, true));
    (K.mesSeries || []).concat(K.mesClasseurs || []).forEach(function (c) {
      var f = frais.find(function (x) { return x.cle === c.cle && x.niveau === c.niveau; });
      if (f) { c.owned = f.owned; c.total = f.total; c.pct = f.pct; c.objectif = f.objectif; }
      // Le classeur ouvert se recompte sur les cartes en mémoire : juste, même après un ajout.
      if (c.id === s.id && (c.niveau || 1) === K.niveau) {
        var a = objectifs.actif(), t = totaux(K.cards);
        c.owned = a.owned; c.total = a.total; c.pct = Math.floor(a.pct);
        // Un classeur tient un exemplaire par pochette ; la série, tous ses exemplaires.
        c.ownedQty = c.niveau ? t.ownedDistinct : t.ownedQty;
        c.valueEur = c.niveau ? totaux(K.cards.map(function (x) { return { price: x.price, qty: Math.min(1, x.qty) }; })).valueEur : t.valueEur;
      }
    });
  }

  function cleSerie() { return CLE.serie + (utilisateur ? utilisateur._id : '') + '.' + (categorieActive || 'tout'); }

  function totaux(cartes) {
    var t = { catalogue: cartes.length, ownedDistinct: 0, ownedQty: 0, singles: 0, duplicatedCards: 0, duplicatedCopies: 0, valueEur: 0, catalogValueEur: 0 };
    cartes.forEach(function (c) {
      t.catalogValueEur += c.price || 0;
      if (c.qty > 0) {
        t.ownedDistinct += 1; t.ownedQty += c.qty; t.valueEur += (c.price || 0) * c.qty;
        if (c.qty > 1) { t.duplicatedCards += 1; t.duplicatedCopies += c.qty; } else t.singles += 1;
      }
    });
    t.extraCopies = t.ownedQty - t.ownedDistinct;
    t.missing = t.catalogue - t.ownedDistinct;
    t.completion = t.catalogue ? Math.round(t.ownedDistinct / t.catalogue * 1000) / 10 : 0;
    t.valueEur = Math.round(t.valueEur * 100) / 100;
    t.catalogValueEur = Math.round(t.catalogValueEur * 100) / 100;
    return t;
  }

  function chargerDonnees() {
    return Promise.all([
      requete('/series/tracked'),
      requete('/favorites'),
      // Un serveur d'avant la 2.0.6 ne connaît pas la limite : l'écran s'en passe.
      requete('/series/binders').catch(function () { return null; })
    ]).then(function (r) {
      var limite = r[2];
      var suivies = r[0].data.map(versSerie);
      var favoris = r[1].data.map(function (f) {
        return { id: String(f._id), name: f.name, color: f.color || '#888888', count: f.cards || 0 };
      });
      if (!suivies.length) return { vide: true, favoris: favoris };

      /* Le classeur d'accueil s'ouvre au lancement ; ensuite, celui qu'on vient
         de choisir reste affiché jusqu'à la fermeture de l'application. */
      var prefere = suivies.find(function (s) { return s.accueil; });
      var cleLancement = 'kb.lance.' + cleSerie();
      try {
        if (prefere && !sessionStorage.getItem(cleLancement)) {
          ecrire(cleSerie(), prefere.id);
          ecrire(CLE.niveau + prefere.id, prefere.accueil > 1 ? String(prefere.accueil) : null);
        }
        sessionStorage.setItem(cleLancement, '1');
      } catch (e) { /* stockage refusé : le dernier classeur affiché reste */ }
      var choisie = lire(cleSerie());
      var courante = suivies.find(function (s) { return s.id === choisie; }) || suivies[0];
      return requete('/series/' + courante.id + '/deck').then(function (deck) {
        /* Le classeur n d'une série : les cartes détenues au moins n fois.
           Les écrans du thème le montrent sans le savoir : chaque carte y vaut
           max(0, quantité − (n − 1)), comme levelFields() côté serveur. */
        var maxQty = deck.cards.reduce(function (m, c) { return Math.max(m, c.qty || 0); }, 0);
        var niveau = Math.max(1, Math.min(MAX_NIVEAUX, Number(lire(CLE.niveau + courante.id)) || 1));
        if (niveau > Math.max(courante.runs || 1, maxQty)) niveau = 1;
        var cartes = deck.cards.map(function (c) {
          return {
            id: String(c.id), index: c.index, number: c.number, identifier: c.identifier || null, name: c.name,
            rarity: c.rarity || '—', illustrator: c.illustrator || '—',
            price: c.price || 0, image: urlImage(c.image), qty: Math.max(0, c.qty - (niveau - 1)), qtyTotale: c.qty,
            // Tirages : ceux qui existent, combien j'en ai de chacun, et les objectifs qui les demandent.
            versions: c.versions || [], tirages: c.held || {}, buts: c.goals || [],
            favorites: c.favorites, firstAt: c.firstAt, lastAt: c.lastAt
          };
        });
        var t = totaux(cartes);
        // L'exemple de saisie (« 51/103 » dans les maquettes) suit la série affichée.
        var ex = cartes.find(function (c) { return c.index === 51; }) || cartes[Math.floor(cartes.length / 2)] || { index: 1, name: '' };
        Object.assign(courante, {
          owned: t.ownedDistinct, ownedQty: t.ownedQty, valueEur: t.valueEur, total: cartes.length, levels: deck.series.levels || courante.levels,
          buts: deck.series.goals || [], but: deck.series.goal || null, binder: binderAuNiveau(courante, niveau),
          dos: deck.series.dos ? urlImage(deck.series.dos) : null,
          // Ce que la caméra lit en bas des cartes : code, langue, total imprimé.
          code: deck.series.code || courante.code, language: deck.series.language || null, printedTotal: deck.series.printedTotal || null
        });
        // La série affichée en tête : les maquettes lisent la première série réelle.
        noterVu(courante.id, niveau);
        var series = [courante].concat(suivies.filter(function (s) { return s !== courante; }));
        var booster = deck.series.booster || courante.booster;
        var classeurs = construireClasseurs(series, courante, niveau, true);
        // Les thèmes lisent les couvertures par leur clé : les couleurs libres en font partie.
        var libres = classeurs.map(function (c) { return c.couverture; }).filter(function (t) { return t.key[0] === '#'; });
        return {
          kibotos: {
            niveau: niveau,
            niveauTitre: titreDe(courante, niveau),
            // « Mes séries » : un classeur par série ; « Mes classeurs » : un par fois.
            mesSeries: construireClasseurs(series, courante, niveau, false),
            mesClasseurs: classeurs,
            limiteClasseurs: limite,
            // Le booster de la série : combien de cartes un lot accepte, et si une carte répétée compte.
            lot: { max: booster.size || BOOSTER_MAX, compteRepetitions: !!booster.countRepeats },
            generatedAt: aujourdhui(),
            today: aujourdhui(),
            imageBase: '',
            currentSeriesId: courante.id,
            exemple: ex.index + '/' + (courante.setNumber || courante.code),
            exempleIndex: String(ex.index),
            exempleNom: ex.name,
            user: { name: utilisateur.displayName, username: utilisateur.username },
            totals: t,
            series: series,
            cards: cartes,
            favorites: favoris,
            binderThemes: BINDER_THEMES.concat(libres)
          }
        };
      });
    });
  }

  /* ───────── Écritures ───────── */
  function carte(ref) {
    var K = window.KIBOTOS;
    if (!K) return null;
    if (ref && typeof ref === 'object') return ref.id ? ref : carte(ref.index);
    var n = Number(ref);
    return K.cards.find(function (c) { return c.index === n; }) || null;
  }

  /* ───────── Le tirage, dans le lot ─────────
     Une ligne du lot d'un thème porte `tirages`, un nom par exemplaire (null : le premier
     tirage de la carte). Ils vivent sur la ligne : retirée, elle les emporte. Le thème pose
     KB.lot.puce(ligne) dans sa ligne et passe `tirages` à KB.ajouterLot. */
  var STYLE_PUCE = '.kb-tirage{position:relative;display:inline-flex;align-self:flex-start;align-items:center;gap:5px;max-width:100%;margin-top:5px;padding:4px 10px;border:1.5px solid currentColor;' +
    'border-radius:999px;background:none;color:inherit;font:inherit;font-size:12px;font-weight:700;line-height:1.25;letter-spacing:0;text-transform:none;text-align:left;cursor:pointer}' +
    '.kb-tirage::after{content:"";position:absolute;inset:-8px -4px}' +
    '.kb-tirage .kb-tirage__nom{display:block;margin:0;color:inherit;font:inherit;letter-spacing:inherit;white-space:normal}' +
    '.kb-tirage svg{flex:none;width:12px;height:12px}' +
    '.kb-tirage--autre{box-shadow:inset 0 0 0 1.5px currentColor}';
  var ICONE_TOUR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg>';
  var lotTirages = {
    /** Le tirage de chaque exemplaire de la ligne, dans l'ordre où ils y sont entrés. */
    lire: function (ligne) {
      var n = ligne.qty || ligne.n || 0, t = (ligne.tirages || []).slice(0, n);
      while (t.length < n) t.push(null);
      return t;
    },
    /** Le bouton à poser dans la ligne ; '' si la carte n'a qu'un tirage. */
    puce: function (ligne) {
      var c = carte(ligne.index || ligne.i);
      if (!c || (c.versions || []).length < 2) return '';
      if (!document.getElementById('kb-style-tirage')) {
        var st = document.createElement('style');
        st.id = 'kb-style-tirage';
        st.textContent = STYLE_PUCE;
        document.head.appendChild(st);
      }
      ligne.tirages = lotTirages.lire(ligne);
      var parNom = c.versions.map(function (v, i) {
        return { nom: v, n: ligne.tirages.filter(function (t) { return t ? t === v : i === 0; }).length };
      }).filter(function (x) { return x.n; });
      var dire = function (nom) { return parNom.length === 1 ? nom(parNom[0].nom) : parNom.map(function (x) { return x.n + '\u00a0' + nom(x.nom); }).join('\u00a0· '); };
      // « Tampon (Professor Program) » : la place manque pour l'occasion, le lecteur d'écran la dit.
      var dit = dire(String), court = dire(function (n) { return n.replace(/ \(.*\)$/, ''); });
      return '<button type="button" class="kb-tirage' + (ligne.tirages.some(Boolean) ? ' kb-tirage--autre' : '') + '" data-kb="tirage-lot:' + c.index + '" ' +
        'aria-label="' + esc(c.name) + ', tirage : ' + esc(dit) + '. Toucher pour changer"><span class="kb-tirage__nom">' + esc(court) + '</span>' + ICONE_TOUR + '</button>';
    },
    /** La combinaison suivante : 2 Standard, puis 1 et 1, puis 2 Reverse, et on recommence. */
    suivant: function (ligne) {
      var c = carte(ligne.index || ligne.i), k = c.versions.length;
      var d = lotTirages.lire(ligne).map(function (t) { return Math.max(0, c.versions.indexOf(t)); }).sort(function (a, b) { return b - a; });
      var i = d.length - 1;
      while (i >= 0 && d[i] >= (i ? d[i - 1] : k - 1)) i--;
      if (i >= 0) d[i]++;
      for (var j = i + 1; j < d.length; j++) d[j] = 0;
      ligne.tirages = d.map(function (v) { return v ? c.versions[v] : null; });
      lotTirages.redire(ligne);
    },
    /** Le tirage du dernier exemplaire entré : celui que la caméra vient de lire. */
    dernier: function (ligne, nom) {
      var c = carte(ligne.index || ligne.i), t = lotTirages.lire(ligne);
      if (nom !== undefined) {
        t[t.length - 1] = nom === c.versions[0] ? null : nom;
        ligne.tirages = t;
        lotTirages.redire(ligne);
      }
      return t[t.length - 1] || c.versions[0];
    },
    /** La ligne du thème qui porte cette carte, ou null hors de l'écran d'ajout. */
    ligne: function (c) { return (lecteurRappels && lecteurRappels.ligne && c && lecteurRappels.ligne(c)) || null; },
    redire: function (ligne) {
      var ancienne = document.querySelector('[data-kb="tirage-lot:' + (ligne.index || ligne.i) + '"]');
      if (!ancienne) return;
      var active = document.activeElement === ancienne, neuve = el(lotTirages.puce(ligne));
      ancienne.replaceWith(neuve);
      if (active) neuve.focus({ preventScroll: true });
    }
  };

  /* Les thèmes confirment eux-mêmes une action, tout de suite : le noyau ne parle
     qu'en cas d'échec. L'écran a alors déjà changé : on recharge, pour qu'il
     redise ce que le serveur a vraiment. */
  function echec(err) {
    toast(err.message || 'Échec de l’enregistrement', 'erreur');
    if (err.statut === 401) { setTimeout(function () { location.replace(RACINE + 'index.html'); }, 1400); return; }
    setTimeout(function () { location.reload(); }, 2200);
    throw err;
  }

  /* Dans le classeur n, une carte vaut max(0, quantité − (n − 1)) : après une
     écriture, on recale ce que le thème a déjà compté sur la quantité réelle. */
  function recaler(c, delta, tirages) {
    var K = window.KIBOTOS;
    c.tirages = c.tirages || {};
    (tirages || []).forEach(function (v) { if (v) c.tirages[v] = (c.tirages[v] || 0) + 1; });
    c.qtyTotale = Math.max(0, (c.qtyTotale || 0) + delta);
    c.tirages = tiragesTenus(c, c.qtyTotale);
    if (K && K.niveau > 1) c.qty = Math.max(0, c.qtyTotale - (K.niveau - 1));
  }

  var KB_ACTIONS = {
    /** Un lot : [{ index | card, qty, tirages }], dans la limite du booster (KIBOTOS.lot), que le serveur vérifie. */
    ajouterLot: function (lignes) {
      var touchees = [], lines = [];
      lignes.forEach(function (l) {
        var c = carte(l.card || l.index);
        if (!c) return;
        var q = Math.max(1, l.qty || 1), tirages = lotTirages.lire({ qty: q, tirages: l.tirages });
        touchees.push([c, q, tirages]);
        // Une ligne du serveur par tirage : l'historique les montre, et les corrige, séparément.
        [null].concat(c.versions || []).forEach(function (v) {
          var n = tirages.filter(function (t) { return t === v; }).length;
          if (n) lines.push(v ? { cardId: c.id, quantity: n, version: v } : { cardId: c.id, quantity: n });
        });
      });
      if (!lines.length) return Promise.resolve(null);
      return requete('/collection/batches', { methode: 'POST', corps: { lines: lines } }).then(function (r) {
        touchees.forEach(function (x) { recaler(x[0], x[1], x[2]); });
        sons.jouer('lot');
        return r;
      }).catch(echec);
    },
    /** +1 (ou −1) exemplaire d'une carte. */
    ajouterExemplaire: function (ref, delta) {
      var c = carte(ref);
      if (!c) return Promise.resolve(null);
      var d = delta === undefined ? 1 : delta;
      if (d > 0) sons.jouer('ajout');
      return requete('/collection/cards/' + c.id + '/increment', { methode: 'POST', corps: { delta: d } }).then(function (r) {
        recaler(c, d);
        relireTirages(c, r);
        return r;
      }).catch(echec);
    },
    /** Le serveur ne range en favori qu'une carte possédée : on le dit avant de toucher à l'écran. */
    peutFavori: function (ref) {
      var c = carte(ref);
      if (c && c.qty > 0) return true;
      toast('Ajoutez d’abord la carte à votre collection', 'erreur');
      return false;
    },
    /** Met une carte dans une liste de favoris, ou l'en retire. */
    favori: function (ref, listeId, mettre) {
      var c = carte(ref);
      if (!c) return Promise.resolve(null);
      return requete('/favorites/' + listeId + '/cards/' + c.id, { methode: 'POST', corps: { remove: !mettre } }).catch(echec);
    }
  };

  /** Ouvre le classeur d'une autre série : on recharge le thème sur elle. */
  function ouvrirSerie(id, hash) {
    var K = window.KIBOTOS;
    if (K && String(id) === K.currentSeriesId && K.niveau === 1) { location.hash = hash || '#/classeur/1'; return; }
    ecrire(CLE.niveau + id, null);
    ecrire(cleSerie(), String(id));
    location.replace(location.pathname + (hash || '#/classeur/1'));
    location.reload();
  }

  /** Ouvre le classeur n d'une série : le thème se recharge sur ce niveau. */
  function ouvrirClasseur(id, n, hash) {
    var K = window.KIBOTOS;
    n = Math.max(1, Number(n) || 1);
    if (K && String(id) === K.currentSeriesId && n === K.niveau && !perime) { location.hash = hash || '#/classeur/1'; return; }
    ecrire(CLE.niveau + id, n > 1 ? String(n) : null);
    ecrire(cleSerie(), String(id));
    location.replace(location.pathname + (hash || '#/classeur/1'));
    location.reload();
  }

  /** La même chose d'une carte de n'importe quelle collection : on y passe d'abord. */
  function allerSerie(id, categorie, hash) {
    var ailleurs = categorieActive && categorie && String(categorie) !== String(categorieActive);
    (ailleurs ? mettreAJourCompte({ activeCategoryId: String(categorie) }) : Promise.resolve()).then(function () {
      if (ailleurs || perime) { ecrire(CLE.niveau + id, null); ecrire(cleSerie(), String(id)); location.replace(location.pathname + hash); location.reload(); return; }
      ouvrirSerie(id, hash);
    }, function (e) { toast(e.message, 'erreur'); });
  }
  /* Un échange noté depuis le carnet change des quantités que le thème a déjà comptées : il se recharge
     quand on y revient, pas avant — à une table d'échange, on en note plusieurs à la suite. */
  var perime = false;
  function rattraper() { if (perime) location.reload(); }

  function changerTheme(id) {
    ecrire(CLE.theme, id);
    location.replace(urlTheme(id, '#/accueil'));
  }

  /* ───────── Couche système : voile, messages, feuilles (Shadow DOM) ─────────
     Isolée des styles du thème, qui changent tout jusqu'au <body>. */
  var hote = null;
  var ombre = null;

  function couche() {
    if (ombre) return ombre;
    if (!document.getElementById('kb-police')) {
      // Une police se déclare dans le document : déclarée dans l'ombre, Chrome l'ignore.
      var st = document.createElement('style');
      st.id = 'kb-police';
      st.textContent = '@font-face{font-family:"KB Inter";src:url("' + RACINE + 'kb/fonts/inter-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-display:swap}';
      document.head.appendChild(st);
    }
    hote = document.createElement('div');
    hote.id = 'kb-systeme';
    document.body.appendChild(hote);
    ombre = hote.attachShadow({ mode: 'open' });
    var lien = document.createElement('link');
    lien.rel = 'stylesheet';
    lien.href = RACINE + 'kb/kb-systeme.css';
    ombre.appendChild(lien);
    return ombre;
  }

  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  /* — Voile de chargement — */
  var voile = null;
  function montrerVoile(themeId) {
    var t = themeInfo(themeId);
    voile = el('<div class="voile" style="--fond:' + t.fond + ';--encre:' + t.encre + ';--accent:' + t.accent + '" role="status" aria-live="polite">' +
      '<div class="voile__marque">Kibôtos</div><div class="voile__barre"><span></span></div><p class="voile__texte">Ouverture de la collection…</p></div>');
    couche().appendChild(voile);
  }
  function cacherVoile() {
    if (!voile) return;
    var v = voile; voile = null;
    v.classList.add('voile--part');
    setTimeout(function () { v.remove(); }, 320);
    ajusterBarres();
  }
  /** `horsLigne` : le serveur ne répond pas ; ce que le téléphone garde se lit quand même. */
  function voileErreur(message, reessayer, horsLigne) {
    if (!voile) montrerVoile(themeCourant() || THEME_PAR_DEFAUT);
    voile.querySelector('.voile__barre').remove();
    voile.querySelector('.voile__texte').textContent = message;
    var actions = el('<div class="voile__actions"></div>');
    var b1 = el('<button type="button" class="bouton bouton--plein">Réessayer</button>');
    b1.addEventListener('click', reessayer);
    var b2 = el('<button type="button" class="bouton">' + (natif ? 'Changer de serveur' : 'Se reconnecter') + '</button>');
    b2.addEventListener('click', function () { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); });
    actions.appendChild(b1);
    if (horsLigne && lire('kb.carnet')) {
      var b3 = el('<button type="button" class="bouton">Mon carnet d’échange, hors ligne</button>');
      b3.addEventListener('click', function () { cacherVoile(); carnet.ouvrir({ aLaFermeture: function () { location.reload(); } }); });
      actions.appendChild(b3);
    }
    actions.appendChild(b2);
    voile.appendChild(actions);
  }

  /* — Le classeur d'un niveau : tout l'écran le montre, un bandeau le rappelle — */
  function bandeauNiveau(K) {
    if (!K || !(K.niveau > 1)) return;
    var b = el('<div class="bandeau-niveau" role="status"><span><b>Classeur ' + K.niveau + '</b> · ' + esc(K.niveauTitre || '') + '</span>' +
      '<button type="button" aria-label="Revenir au classeur 1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>');
    b.querySelector('button').addEventListener('click', function () { ouvrirClasseur(K.currentSeriesId, 1, location.hash); });
    couche().appendChild(b);
  }

  /* — Messages — */
  var zoneMessages = null;
  function toast(texte, ton) {
    if (!document.body) return;
    if (!zoneMessages) { zoneMessages = el('<div class="messages" role="status" aria-live="polite"></div>'); couche().appendChild(zoneMessages); }
    var m = el('<p class="message' + (ton === 'erreur' ? ' message--erreur' : '') + '"></p>');
    m.textContent = texte;
    zoneMessages.appendChild(m);
    setTimeout(function () { m.classList.add('message--part'); }, 2600);
    setTimeout(function () { m.remove(); }, 3000);
  }

  /* — Feuilles — */
  var feuilleOuverte = null;
  function ouvrirFeuille(titre, contenu, options) {
    options = options || {};
    fermerFeuille(true);
    var f = el('<div class="feuille-fond"><section class="feuille" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '">' +
      '<header class="feuille__tete"><h2>' + esc(titre) + '</h2>' +
      (options.fixe ? '' : '<button type="button" class="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>') +
      '</header><div class="feuille__corps"></div></section></div>');
    f.querySelector('.feuille__corps').appendChild(contenu);
    if (!options.fixe) {
      f.querySelector('.fermer').addEventListener('click', function () { fermerFeuille(); });
      f.addEventListener('click', function (e) { if (e.target === f) fermerFeuille(); });
    }
    couche().appendChild(f);
    feuilleOuverte = { el: f, fixe: !!options.fixe, retour: document.activeElement, aLaFermeture: options.aLaFermeture };
    requestAnimationFrame(function () { f.classList.add('feuille-fond--ouverte'); });
    ajusterBarres('DARK');
    // Le focus va à la feuille elle-même : un lecteur d'écran l'annonce, et
    // aucun anneau ne s'allume sous le doigt.
    var feuille = f.querySelector('.feuille');
    feuille.tabIndex = -1;
    feuille.focus({ preventScroll: true });
    return f;
  }
  function fermerFeuille(immediat) {
    if (!feuilleOuverte) return false;
    if (feuilleOuverte.fixe && !immediat) return false;
    var f = feuilleOuverte; feuilleOuverte = null;
    if (immediat) f.el.remove();
    else { f.el.classList.remove('feuille-fond--ouverte'); setTimeout(function () { f.el.remove(); }, 260); }
    if (f.retour && f.retour.focus) f.retour.focus({ preventScroll: true });
    if (f.aLaFermeture) f.aLaFermeture();
    ajusterBarres();
    return true;
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && feuilleOuverte) { e.stopPropagation(); fermerFeuille(); } }, true);

  /* ───────── Diamants, VIP, scans (kb/boutique.js) ─────────
     `economie` : la dernière réponse du serveur. Sans réglage publié par le back-office, ou face
     à un serveur d'avant la 2.5.0, `enabled` manque et rien ne s'affiche. */
  var economie = null;
  function boutiqueOuverte() { return !!(economie && economie.enabled); }
  function connexionDuJour() {
    requete('/economy/connexion', { methode: 'POST', corps: {} }).then(function (r) {
      economie = r.state;
      if (r.granted) toast('+' + fmtNb.format(r.granted) + (r.granted > 1 ? ' diamants' : ' diamant') + ' pour votre connexion du jour');
    }, function () { /* la collection s'ouvre sans eux */ });
  }
  function boutique() {
    chargerPartie('boutique', 'La boutique n’a pas pu se charger').then(function () { window.KBBoutique.ouvrir(); }, function (e) { toast(e.message, 'erreur'); });
  }
  /** Identifiant d'une opération : le serveur ne la fait qu'une fois. */
  function nouvelleOperation() {
    var o = crypto.getRandomValues(new Uint8Array(16));
    return [].map.call(o, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  /* ───────── Réglages ───────── */
  function blocThemes(actif) {
    var b = el('<div class="themes" role="list"></div>');
    THEMES.forEach(function (t) {
      var tuile = el('<button type="button" class="theme" role="listitem" aria-pressed="' + (t.id === actif) + '" style="--fond:' + t.fond + ';--encre:' + t.encre + ';--accent:' + t.accent + '">' +
        '<img src="' + RACINE + 'themes/' + t.id + '/favicon.svg" alt="" width="40" height="40">' +
        '<span class="theme__nom">' + esc(t.nom) + '</span><span class="theme__matiere">' + esc(t.matiere) + '</span>' +
        (t.id === actif ? '<span class="theme__actif">Actif</span>' : '') + '</button>');
      tuile.addEventListener('click', function () { if (t.id !== actif) changerTheme(t.id); else fermerFeuille(); });
      b.appendChild(tuile);
    });
    return b;
  }

  function ligneSerie(s, courante) {
    var bt = BINDER_THEMES.find(function (x) { return x.key === s.theme; }) || BINDER_THEMES[0];
    var av = avancement(s, 1);
    var pct = av.total ? Math.floor(av.owned / av.total * 100) : 0;
    var l = el('<button type="button" class="serie' + (courante ? ' serie--courante' : '') + '" aria-current="' + (courante ? 'true' : 'false') + '">' +
      '<span class="serie__dos" style="background:linear-gradient(160deg,' + bt.from + ',' + bt.to + ');color:' + bt.ink + '">' + esc(s.code || '') + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(s.name) + '</span>' +
      '<span class="serie__meta">' + av.owned + ' / ' + av.total + ' · ' + pct + ' %' + (av.but ? ' · ' + esc(av.but.short) : '') + (s.alias ? ' · « ' + esc(s.alias) + ' »' : '') + '</span></span>' +
      (courante ? '<span class="pastille">Affichée</span>' : '') + '</button>');
    l.addEventListener('click', function () { fermerFeuille(true); ouvrirSerie(s.id, '#/accueil'); });
    return l;
  }

  /* — Classeurs : combien, et la couverture de chacun — */
  function texteClasseurs(K) {
    var l = K && K.limiteClasseurs;
    if (!l) return '';
    return l.used + ' classeur' + (l.used > 1 ? 's' : '') + ' sur ' + l.max +
      (l.remaining ? ' · encore ' + l.remaining + ' libre' + (l.remaining > 1 ? 's' : '') : ' : limite atteinte');
  }

  function blocClasseurs(K) {
    var b = el('<div class="classeurs"></div>');
    var texte = texteClasseurs(K);
    b.appendChild(el('<p class="discret">' + (texte ? esc(texte) + '. ' : '') +
      'Une série faite trois fois tient dans trois classeurs. Touchez-en un pour choisir sa couverture.</p>'));
    var liste = el('<div class="series"></div>');
    var tous = (K.mesClasseurs || []).filter(function (c) { return !c.demo; });
    tous.slice(0, LISTE_MAX).forEach(function (c) {
      var t = c.couverture;
      var l = el('<button type="button" class="serie">' +
        '<span class="serie__dos" style="background:' + c.fond + ';color:' + t.ink + '">' + esc(c.code || '') + '</span>' +
        '<span class="serie__texte"><span class="serie__nom">' + esc(c.titre) + '</span>' +
        '<span class="serie__meta">' + (c.runs > 1 ? 'Classeur ' + c.niveau + ' sur ' + c.runs + ' · ' : '') +
        (c.titre !== c.serieNom ? esc(c.serieNom) + ' · ' : '') + esc(t.label) + '</span></span>' +
        '<span class="pastille">Couverture</span></button>');
      l.addEventListener('click', function () { habiller(c.id, c.niveau || 1); });
      liste.appendChild(l);
    });
    if (tous.length > LISTE_MAX) liste.appendChild(boutonMur(tous.length));
    b.appendChild(liste);
    return b;
  }

  /** La feuille qui habille le classeur n d'une série suivie : n'importe laquelle. */
  function habiller(id, n) {
    var K = window.KIBOTOS;
    var s = K && (K.series || []).find(function (x) { return x.id === String(id); });
    if (!s || s.demo) return;
    ouvrirFeuille('Couverture du classeur', editeurCouvertures(s, Number(n) || 1));
  }

  /** Des pastilles de couleur, et la sienne, relevée sur le vrai classeur. `poser(null)` : automatique. */
  function teintes(nom, liste, valeur, poser) {
    var b = el('<div class="teintes" role="group" aria-label="' + esc(nom) + '"></div>');
    liste.forEach(function (t) {
      var o = el('<button type="button" class="teinte"><span style="' + (t.v ? 'background:' + t.v : '') + '" aria-hidden="true"></span>' + esc(t.nom) + '</button>');
      o.addEventListener('click', function () { poser(t.v); });
      b.appendChild(o);
    });
    var sienne = el('<label class="teinte teinte--libre"><span aria-hidden="true"></span>La mienne<input type="color" aria-label="' + esc(nom) + ' : une autre"></label>');
    sienne.lastChild.addEventListener('input', function (e) { poser(e.target.value); });
    b.appendChild(sienne);
    b.maj = function () {
      var v = valeur() || null, connue = false;
      liste.forEach(function (t, i) { var on = t.v === v; connue = connue || on; b.children[i].setAttribute('aria-pressed', String(on)); });
      sienne.classList.toggle('teinte--choisie', !connue);
      sienne.firstChild.style.background = connue ? '' : v;
      sienne.lastChild.value = connue || !v ? '#4a5568' : v;
    };
    b.maj();
    return b;
  }

  function editeurCouvertures(s, nDepart) {
    var b = el('<div class="classeurs"></div>');
    var runs = Math.max(1, s.runs || 1);
    var covers = JSON.parse(JSON.stringify(s.covers || {}));
    covers[1] = Object.assign({}, covers[1] || {}, { theme: s.themeChoisi });
    var n = Math.min(Math.max(1, nDepart || 1), runs);

    var editeur = el('<div class="couv-editeur"><p class="sous-titre">Couverture' + (runs > 1 ? 's' : '') + ' de « ' + esc(s.name) + ' »</p></div>');
    var onglets = el('<div class="puces" role="tablist" aria-label="Classeur à habiller"></div>');
    var zone = el('<div class="couv-zone"></div>');
    if (runs > 1) editeur.appendChild(onglets);
    editeur.appendChild(zone);
    b.appendChild(editeur);

    function apercu() {
      var c = covers[n] || {};
      var vue = Object.assign({}, s, {
        theme: covers[1].theme || autoThemeKey(s),
        covers: Object.assign({}, covers, { 1: Object.assign({}, covers[1], { theme: undefined }) })
      });
      var t = couvertureParCle(n === 1 ? vue.theme : couvertureDe(vue, n)) || BINDER_THEMES[0];
      var titre = c.title || titreDe(s, n);
      var voir = {};
      (c.show || DEFAULT_SHOW).forEach(function (k) { voir[k] = true; });
      var lv = niveauDe(s, n), av = avancement(s, n);
      var pct = av.total ? Math.floor(av.owned / av.total * 100) : 0;
      return '<div class="couv-apercu" style="background:' + fondCouverture(t) + ';color:' + t.ink + '" aria-hidden="true">' +
        '<span class="couv-apercu__haut">' + (voir.code ? '<b style="color:' + t.accent + '">' + esc(s.code || '') + '</b>' : '<b></b>') +
        (voir.fois && runs > 1 ? '<i>' + n + '/' + runs + '</i>' : '') + '</span>' +
        '<span class="couv-apercu__titre" style="background:' + (t.light ? 'rgba(255,255,255,.32)' : 'rgba(0,0,0,.2)') + '">' + esc(titre) +
        (voir.serie && titre !== s.name ? '<small>' + esc(s.name) + '</small>' : '') + '</span>' +
        '<span class="couv-apercu__bas">' + (voir.cartes ? av.owned + ' / ' + av.total : '') + (voir.pourcentage ? '<b>' + pct + ' %</b>' : '') + '</span>' +
        (voir.valeur ? '<span class="couv-apercu__valeur">' + eur(lv.valueEur || 0) + '</span>' : '') +
        '</div>';
    }

    function dessiner() {
      onglets.innerHTML = '';
      for (var k = 1; k <= runs; k += 1) {
        (function (k) {
          var o = el('<button type="button" class="puce" role="tab" aria-selected="' + (k === n) + '">Classeur ' + k + '</button>');
          o.addEventListener('click', function () { n = k; dessiner(); });
          onglets.appendChild(o);
        })(k);
      }
      var c = covers[n] = covers[n] || {};
      zone.innerHTML = '';
      var haut = el('<div class="couv-haut">' + apercu() + '</div>');
      var champ = el('<label class="champ"><span>Titre sur la couverture</span><input type="text" maxlength="' + 40 + '" autocomplete="off"></label>');
      var entree = champ.querySelector('input');
      entree.value = c.title || '';
      entree.placeholder = titreDe(s, n);
      // Seul l'aperçu se redessine : le champ garde le focus et ce qui est tapé.
      entree.addEventListener('input', function () { c.title = entree.value; haut.querySelector('.couv-apercu').outerHTML = apercu(); });
      var droite = el('<div class="couv-champs"></div>');
      droite.appendChild(champ);
      haut.appendChild(droite);
      zone.appendChild(haut);

      var infos = el('<div class="puces" role="group" aria-label="Ce que la couverture affiche"></div>');
      var montres = c.show ? c.show.slice() : DEFAULT_SHOW.slice();
      COVER_FIELDS.forEach(function (f) {
        var on = montres.indexOf(f.key) >= 0;
        var p = el('<button type="button" class="puce" aria-pressed="' + on + '">' + esc(f.label) + '</button>');
        p.addEventListener('click', function () {
          on = !on;
          if (on) montres.push(f.key); else montres = montres.filter(function (k) { return k !== f.key; });
          c.show = COVER_FIELDS.map(function (x) { return x.key; }).filter(function (k) { return montres.indexOf(k) >= 0; });
          p.setAttribute('aria-pressed', String(on));
          haut.querySelector('.couv-apercu').outerHTML = apercu();
        });
        infos.appendChild(p);
      });
      zone.appendChild(el('<p class="discret">Ce qu’elle affiche</p>'));
      zone.appendChild(infos);

      var nuancier = el('<div class="nuancier" role="radiogroup" aria-label="Couleur ou matière du classeur ' + n + '"></div>');
      var choix = [{ key: null, label: 'Auto' }].concat(BINDER_THEMES);
      choix.forEach(function (t) {
        var actif = (c.theme || null) === t.key;
        var vue = t.key ? t : couvertureParCle(n === 1 ? autoThemeKey(s) : couvertureDe(Object.assign({}, s, { theme: covers[1].theme || autoThemeKey(s), covers: {} }), n));
        var bt = el('<button type="button" class="nuance" role="radio" aria-checked="' + actif + '" title="' + esc(t.label) + '">' +
          '<span class="nuance__couv" style="background:' + fondCouverture(vue) + '"></span><span class="nuance__nom">' + esc(t.label) + '</span></button>');
        bt.addEventListener('click', function () { c.theme = t.key; dessiner(); });
        nuancier.appendChild(bt);
      });
      zone.appendChild(el('<p class="discret">Couleur ou matière</p>'));
      zone.appendChild(nuancier);
      // La couleur exacte du vrai classeur ; l'encre s'y accorde (kb/regles.js, freeCover).
      var libre = c.theme && c.theme[0] === '#';
      var sienne = el('<label class="choix-ligne" ' + (libre ? 'aria-checked="true"' : '') + '><span class="nuance__couv" style="background:' + (libre ? fondCouverture(couvertureParCle(c.theme)) : 'conic-gradient(#e5484d, #f5b83d, #46a758, #3e8ed0, #8e4ec6, #e5484d)') + '" aria-hidden="true"></span>' +
        '<span class="serie__texte"><span class="serie__nom">La couleur exacte de mon classeur</span><span class="serie__meta">Relevez-la sur le vrai : Kibôtos choisit l’encre lisible dessus.</span></span><input class="couleur-cachee" type="color" aria-label="La couleur exacte de mon classeur"></label>');
      sienne.lastChild.value = libre ? c.theme : '#2f6f8f';
      sienne.lastChild.addEventListener('change', function (e) { c.theme = e.target.value; dessiner(); });
      zone.appendChild(sienne);

      var enreg = el('<button type="button" class="bouton bouton--large bouton--plein">Enregistrer ' + (runs > 1 ? 'les couvertures' : 'la couverture') + '</button>');
      enreg.addEventListener('click', function () {
        enreg.disabled = true;
        var envoi = {};
        Object.keys(covers).forEach(function (k) {
          var v = covers[k] || {};
          envoi[k] = { theme: Number(k) === 1 ? undefined : v.theme || undefined, layout: v.layout, title: (v.title || '').trim() || undefined, show: v.show };
        });
        requete('/series/' + s.id, { methode: 'PATCH', corps: { theme: covers[1].theme || null, covers: envoi } }).then(function () {
          toast('Couvertures enregistrées');
          setTimeout(function () { location.reload(); }, 500);
        }, function (err) { enreg.disabled = false; toast(err.message, 'erreur'); });
      });
      zone.appendChild(enreg);
    }
    dessiner();
    return b;
  }

  /* ───────── Le classeur : tel qu'il est sur l'étagère (kb/mon-classeur.js) ─────────
     Une seule feuille pour les sept thèmes, ouverte par la petite icône posée
     sur leur classeur (data-kb="reglages-classeur"). */
  function reglagesClasseur() {
    if (!serieAffichee()) return;
    chargerPartie('mon-classeur', 'Les réglages du classeur n’ont pas pu se charger')
      .then(function () { window.KBMonClasseur.ouvrir(); }, function (e) { toast(e.message, 'erreur'); });
  }

  function apercuCouverture(c) {
    var t = c.couverture;
    return '<span class="serie__dos" style="background:' + c.fond + ';color:' + t.ink + '">' + esc(c.code || '') + '</span>';
  }

  /** L'étoile : ce classeur s'ouvre à l'accueil, au lancement de l'application. */
  function boutonAccueil(s, n) {
    var b = el('<button type="button" class="choix-ligne etoile"><span class="etoile__ico" aria-hidden="true">' + ICONE_ETOILE + '</span>' +
      '<span class="serie__texte"><span class="serie__nom"></span><span class="serie__meta">Il s’ouvre à l’accueil chaque fois que vous lancez Kibôtos. Un seul par collection.</span></span></button>');
    function dire() {
      var oui = s.accueil === n;
      b.setAttribute('aria-pressed', String(oui));
      b.querySelector('.serie__nom').textContent = oui ? 'Classeur d’accueil' : 'En faire mon classeur d’accueil';
    }
    b.addEventListener('click', function () {
      var oui = s.accueil === n;
      b.disabled = true;
      requete('/series/' + s.id, { methode: 'PATCH', corps: { accueil: oui ? null : n } }).then(function () {
        var K = window.KIBOTOS;
        (K.series || []).forEach(function (x) { if (x !== s && !oui) x.accueil = null; });
        s.accueil = oui ? null : n;
        b.disabled = false;
        dire();
        toast(oui ? 'Plus de classeur d’accueil' : 'Classeur d’accueil choisi');
      }, function (err) { b.disabled = false; toast(err.message, 'erreur'); });
    });
    dire();
    return b;
  }

  /** Le cœur : ce classeur se range en tête de la bibliothèque, et sous le filtre « Favoris ». */
  function boutonFavori(s, n) {
    var b = el('<button type="button" class="choix-ligne etoile"><span class="etoile__ico" aria-hidden="true">' + ICONE_COEUR + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">Classeur favori</span><span class="serie__meta">Il se range en tête de « Mes classeurs ».</span></span></button>');
    b.setAttribute('aria-pressed', String(s.favoris.indexOf(n) >= 0));
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(bibliotheque.favori(s.id + ':' + n))); });
    return b;
  }

  /** Changer le classeur de l'accueil d'un toucher, et choisir celui qu'on préfère. */
  /** `vers` : l'écran où montrer le classeur choisi (l'accueil si rien n'est dit). */
  /* Dans une feuille, une longue liste ne se lit pas : elle se cherche, ou se voit sur le mur. */
  var LISTE_COURTE = 8, LISTE_MAX = 30;
  function boutonMur(n) {
    var b = el('<button type="button" class="bouton bouton--large">Voir les ' + fmtNb.format(n) + ' classeurs</button>');
    b.addEventListener('click', function () { fermerFeuille(true); mur.ouvrir(); });
    return b;
  }
  function choisirClasseur(vers) {
    vers = vers || '#/accueil';
    var K = window.KIBOTOS;
    if (!K) return;
    var corps = el('<div class="reglages"></div>');
    var sListe = el('<section class="section"><p class="discret">Touchez un classeur pour l’afficher. L’étoile en fait votre classeur d’accueil, ouvert au lancement.</p></section>');
    var liste = el('<div class="series"></div>');
    var tous = (K.mesClasseurs || []).filter(function (c) { return !c.demo; }).sort(function (a, b) { return (b.courant - a.courant) || (b.favori - a.favori) || (b.ouvert - a.ouvert); });
    var champ = el('<label class="champ"><input type="search" autocomplete="off" enterkeyhint="search" placeholder="Nom ou code" aria-label="Chercher un classeur"></label>');
    champ.hidden = tous.length <= LISTE_COURTE;
    champ.addEventListener('input', dessiner);
    sListe.appendChild(champ);
    function dessiner() {
      var trouves = tous.filter(function (c) { return repondBiblio(c, champ.querySelector('input').value.trim()); });
      liste.innerHTML = '';
      trouves.slice(0, LISTE_MAX).forEach(function (c) {
        var s = (K.series || []).find(function (x) { return x.id === c.id; });
        var n = c.niveau || 1;
        var prefere = !!s && s.accueil === n;
        var ligne = el('<div class="serie serie--double' + (c.courant ? ' serie--courante' : '') + '">' +
          '<button type="button" class="serie__ouvrir">' + apercuCouverture(c) +
          '<span class="serie__texte"><span class="serie__nom">' + esc(c.titre) + (c.courant ? '<span class="pastille pastille--ligne">Affiché</span>' : '') + '</span>' +
          '<span class="serie__meta">' + (c.runs > 1 ? 'Classeur ' + n + ' sur ' + c.runs + ' · ' : '') + (c.titre !== c.serieNom ? esc(c.serieNom) + ' · ' : '') +
          c.owned + ' / ' + c.total + (c.objectif ? ' · ' + esc(c.objectif.court) : '') + '</span></span></button>' +
          '<button type="button" class="etoile-seule" aria-pressed="' + prefere + '" aria-label="' + (prefere ? 'Classeur d’accueil' : 'En faire le classeur d’accueil') + ' : ' + esc(c.titre) + '">' + ICONE_ETOILE + '</button></div>');
        ligne.querySelector('.serie__ouvrir').addEventListener('click', function () {
          fermerFeuille(true);
          if (c.courant) { location.hash = vers; return; }
          ouvrirClasseur(c.id, n, vers);
        });
        ligne.querySelector('.etoile-seule').addEventListener('click', function (e) {
          var bt = e.currentTarget;
          bt.disabled = true;
          requete('/series/' + c.id, { methode: 'PATCH', corps: { accueil: prefere ? null : n } }).then(function () {
            (K.series || []).forEach(function (x) { if (!prefere) x.accueil = null; });
            if (s) s.accueil = prefere ? null : n;
            toast(prefere ? 'Plus de classeur d’accueil' : '« ' + c.titre + ' » s’ouvrira à l’accueil');
            dessiner();
          }, function (err) { bt.disabled = false; toast(err.message, 'erreur'); });
        });
        liste.appendChild(ligne);
      });
      if (trouves.length > LISTE_MAX) liste.appendChild(boutonMur(trouves.length));
    }
    dessiner();
    sListe.appendChild(liste);
    corps.appendChild(sListe);
    var pied = el('<section class="section"><button type="button" class="bouton bouton--large">Suivre d’autres séries</button></section>');
    pied.querySelector('button').addEventListener('click', function () { reglages('catalogue'); });
    corps.appendChild(pied);
    ouvrirFeuille('Choisir le classeur', corps);
  }

  var ICONE_COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.2S3.6 15.3 3.6 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.6c0 6-8.4 10.9-8.4 10.9z"/></svg>';
  var ICONE_ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';

  /* ───────── Objectifs et tirages : deux feuilles, les mêmes dans les sept thèmes ───────── */
  var LISTE_PAS = 40;

  /** Choisir son objectif, et voir ce qui manque pour le finir (data-kb="objectifs"). */
  function feuilleObjectifs() {
    var K = window.KIBOTOS, s = serieAffichee();
    if (!s) return;
    if (!s.buts.length) { toast('Cette série n’a pas d’objectif : elle se suit en entier.'); return; }
    var corps = el('<div class="reglages"></div>'), montrees = LISTE_PAS;
    var sChoix = el('<section class="section"><div class="choix-liste" role="radiogroup" aria-label="Mon objectif"></div></section>');
    var sListe = el('<section class="section"></section>');
    corps.appendChild(sChoix);
    corps.appendChild(sListe);

    function dessiner() {
      var choix = sChoix.firstChild;
      choix.innerHTML = '';
      objectifs.liste().forEach(function (o) {
        var l = el('<button type="button" class="choix-ligne but" role="radio" aria-checked="' + o.actif + '"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
          '<span class="serie__texte"><span class="but__tete"><span class="serie__nom">' + esc(o.nom) + '</span><b>' + Math.floor(o.pct) + ' %</b></span>' +
          '<span class="but__barre" aria-hidden="true"><i style="width:' + o.pct + '%"></i></span>' +
          '<span class="serie__meta">' + fmtNb.format(o.owned) + ' / ' + fmtNb.format(o.total) + (o.manque ? ' · ' + fmtNb.format(o.manque) + ' à trouver' : ' · complet') +
          (o.note ? '<br>' + esc(o.note) : '') + '</span></span></button>');
        l.addEventListener('click', function () { objectifs.choisir(o.cle); montrees = LISTE_PAS; dessiner(); });
        choix.appendChild(l);
      });
      var a = objectifs.actif();
      var manquantes = objectifs.cartes().filter(objectifs.aTrouver);
      sListe.innerHTML = '<h3>À trouver' + (K.niveau > 1 ? ' · classeur ' + K.niveau : '') + '</h3>';
      if (!manquantes.length) { sListe.appendChild(el('<p class="discret">Rien : « ' + esc(a.nom) + ' » est complet.</p>')); return; }
      var liste = el('<div class="series"></div>');
      manquantes.slice(0, montrees).forEach(function (c) {
        var t = tiragesManquants(c, a.cle);
        var l = el('<button type="button" class="serie manquante"><img class="mini-carte" src="' + esc(c.image) + '" alt="" loading="lazy" decoding="async">' +
          '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) + ' · ' + esc(c.rarity) + '</span></span>' +
          (t.length ? '<span class="pastille pastille--creuse">' + esc(t.join(', ')) + '</span>' : '') + '</button>');
        l.addEventListener('click', function () { fermerFeuille(true); location.hash = '#/carte/' + c.index; });
        liste.appendChild(l);
      });
      sListe.appendChild(liste);
      if (manquantes.length > montrees) {
        var plus = el('<button type="button" class="bouton bouton--large">Voir plus (' + (manquantes.length - montrees) + ')</button>');
        plus.addEventListener('click', function () { montrees += LISTE_PAS * 3; dessiner(); });
        sListe.appendChild(plus);
      }
    }
    dessiner();
    ouvrirFeuille('Mon objectif', corps);
  }

  /** Les tirages d'une carte : en ajouter un, ou dire que l'un des miens est une reverse (data-kb="tirages:<index>"). */
  function feuilleTirages(ref) {
    var c = carte(ref);
    if (!c || (c.versions || []).length < 2) return;
    var corps = el('<div class="reglages"></div>');
    function ecrire(chemin, methode, corpsEnvoye) {
      var avant = pageAffichee();
      return requete('/collection/cards/' + c.id + chemin, { methode: methode, corps: corpsEnvoye }).then(function (item) {
        var ajoutes = (item.quantity || 0) - (c.qtyTotale || 0);
        relireTirages(c, item);
        c.qtyTotale = item.quantity || 0;
        c.qty = Math.max(0, c.qtyTotale - ((window.KIBOTOS.niveau || 1) - 1));
        if (ajoutes > 0) sons.jouer('ajout');
        dessiner();
        redessiner('tirage', avant, Promise.resolve());
      }, function (err) { toast(err.message, 'erreur'); dessiner(); });
    }
    function dessiner() {
      var tirages = objectifs.tirages(c), premier = tirages[0];
      corps.innerHTML = '';
      corps.appendChild(el('<section class="section"><div class="serie serie--fixe"><img class="mini-carte" src="' + esc(c.image) + '" alt="">' +
        '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) + ' · ' + (c.qtyTotale || 0) + ' exemplaire' + (c.qtyTotale > 1 ? 's' : '') + '</span></span></div></section>'));
      var s = el('<section class="section"><p class="discret">Un exemplaire dont vous ne dites rien compte comme « ' + esc(premier.nom) + ' ».</p></section>');
      tirages.forEach(function (t, i) {
        var l = el('<div class="tirage' + (t.n ? ' tirage--la' : '') + '"><div class="tirage__tete"><span class="serie__nom">' + esc(t.nom) + '</span><b>' + (t.n ? '×' + t.n : t.manque ? 'à trouver' : 'aucun') + '</b></div>' +
          '<div class="tirage__gestes"><button type="button" class="bouton bouton--petit bouton--plein" data-geste="plus">J’en ai un de plus</button>' +
          (i > 0 && premier.n ? '<button type="button" class="bouton bouton--petit" data-geste="est">C’est l’un de mes ' + premier.n + ' « ' + esc(premier.nom) + ' »</button>' : '') +
          (i > 0 && t.n ? '<button type="button" class="bouton bouton--petit" data-geste="non">Je me suis trompé</button>' : '') + '</div></div>');
        l.addEventListener('click', function (e) {
          var b = e.target.closest('[data-geste]');
          if (!b) return;
          [].forEach.call(corps.querySelectorAll('button'), function (x) { x.disabled = true; });
          var v = {};
          v[t.nom] = b.dataset.geste === 'est' ? t.n + 1 : t.n - 1;
          if (b.dataset.geste === 'plus') ecrire('/increment', 'POST', { delta: 1, version: t.nom });
          else ecrire('', 'PATCH', { versions: v });
        });
        s.appendChild(l);
      });
      corps.appendChild(s);
    }
    dessiner();
    ouvrirFeuille('Tirages', corps);
  }

  /* ───────── Céder une carte : échange, don, vente, perte ─────────
     Mêmes règles que le web (section 12) : confirmé avant écriture, annulable
     dans l'historique ; les exemplaires qui partent sont les plus récents. */
  var MOUVEMENTS = [
    { cle: 'trade', nom: 'Échanger', verbe: 'Échanger', aide: 'Elle part, une autre arrive.' },
    { cle: 'gift', nom: 'Donner', verbe: 'Donner', aide: 'Elle part, sans contrepartie.' },
    { cle: 'sale', nom: 'Vendre', verbe: 'Vendre', aide: 'Elle part contre un prix (0,10 € par défaut).' },
    { cle: 'loss', nom: 'Perdue', verbe: 'Déclarer perdue', aide: 'Elle n’est plus dans vos cartes.' }
  ];
  var NOMS_MOUVEMENT = { trade: 'Échange', gift: 'Don', sale: 'Vente', loss: 'Perte' };

  function ceder(ref) {
    var c = carte(ref);
    if (!c) return;
    if (!c.qtyTotale) { toast('Vous n’avez pas encore cette carte : rien à céder.'); return; }
    var tenus = objectifs.tirages(c).filter(function (t) { return t.n; });
    var etat = { kind: 'trade', quantity: 1, part: '', recue: null, arrive: '', prix: '', person: '', place: '', note: '' };
    /** Combien peuvent partir : tous, ou ceux du tirage choisi. */
    function cedables() {
      var t = tenus.find(function (x) { return x.nom === etat.part; });
      return Math.min(99, t ? t.n : c.qtyTotale);
    }
    var corps = el('<div class="reglages"></div>');
    var tete = el('<section class="section"><div class="serie serie--fixe">' + (c.image ? '<img class="mini-carte" src="' + esc(c.image) + '" alt="">' : '') +
      '<span class="serie__texte"><span class="serie__nom">' + esc(c.name) + '</span><span class="serie__meta">n° ' + esc(c.number) +
      ' · ' + c.qtyTotale + ' exemplaire' + (c.qtyTotale > 1 ? 's' : '') + '</span></span></div></section>');
    corps.appendChild(tete);

    var sGenre = el('<section class="section"><h3>Ce que devient la carte</h3></section>');
    var genres = el('<div class="choix-liste" role="radiogroup" aria-label="Type de mouvement"></div>');
    MOUVEMENTS.forEach(function (m) {
      var l = el('<button type="button" class="choix-ligne" role="radio" aria-checked="false"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
        '<span class="serie__texte"><span class="serie__nom">' + m.nom + '</span><span class="serie__meta">' + m.aide + '</span></span></button>');
      l.dataset.v = m.cle;
      l.addEventListener('click', function () { etat.kind = m.cle; dessiner(); });
      genres.appendChild(l);
    });
    sGenre.appendChild(genres);
    corps.appendChild(sGenre);

    var details = el('<section class="section"></section>');
    corps.appendChild(details);
    var recap = el('<section class="section recap" aria-live="polite"></section>');
    corps.appendChild(recap);

    // Les champs gardent ce qu'on a tapé d'un type à l'autre : seuls ceux du type changent.
    var champQte = el('<label class="champ"><span>Combien d’exemplaires</span><input type="number" inputmode="numeric" min="1" max="' + cedables() + '" value="1"></label>');
    champQte.querySelector('input').addEventListener('input', function (e) { etat.quantity = Math.max(1, Math.min(cedables(), Number(e.target.value) || 1)); majRecap(); });
    /** Un tirage à choisir, en puces ; `surChoix` reçoit son nom. */
    function choixTirage(titre, options, choisi, surChoix) {
      var b = el('<div class="champ"><span>' + titre + '</span><div class="puces" role="radiogroup" aria-label="' + titre + '"></div></div>');
      options.forEach(function (o) {
        var p = el('<button type="button" class="puce" role="radio" aria-checked="' + (o.nom === choisi) + '">' + esc(o.texte) + '</button>');
        p.addEventListener('click', function () { surChoix(o.nom); });
        b.lastElementChild.appendChild(p);
      });
      return b;
    }
    var champPrix = el('<label class="champ"><span>Prix de vente, par exemplaire (€)</span><input type="text" inputmode="decimal" placeholder="0,10" autocomplete="off"></label>');
    champPrix.querySelector('input').addEventListener('input', function (e) { etat.prix = e.target.value; majRecap(); });
    var recherche = el('<div class="catalogue"><label class="champ"><span>La carte reçue en échange</span><input type="search" inputmode="search" autocomplete="off" placeholder="Nom ou numéro"></label><div class="catalogue__liste" aria-live="polite"></div></div>');
    var libres = el('<div class="champs-libres">' +
      '<label class="champ"><span>Avec qui (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="person"></label>' +
      '<label class="champ"><span>Où (facultatif)</span><input type="text" maxlength="120" autocomplete="off" data-cle="place"></label>' +
      '<label class="champ"><span>Commentaire (facultatif)</span><input type="text" maxlength="600" autocomplete="off" data-cle="note"></label></div>');
    [].forEach.call(libres.querySelectorAll('input'), function (i) { i.addEventListener('input', function () { etat[i.dataset.cle] = i.value; }); });

    var minuteur = null;
    var champRecherche = recherche.querySelector('input');
    var resultats = recherche.querySelector('.catalogue__liste');
    champRecherche.addEventListener('input', function () {
      clearTimeout(minuteur);
      minuteur = setTimeout(chercher, 280);
    });
    function chercher() {
      var q = champRecherche.value.trim();
      if (q.length < 2) { resultats.innerHTML = ''; return; }
      resultats.innerHTML = '<p class="discret">Recherche…</p>';
      requete('/series/cards/search?limit=10&q=' + encodeURIComponent(q)).then(function (r) {
        resultats.innerHTML = '';
        if (!r.data.length) { resultats.innerHTML = '<p class="discret">Aucune carte pour « ' + esc(q) + ' ».</p>'; return; }
        r.data.forEach(function (x) {
          if (String(x._id) === c.id) return;
          var choisie = etat.recue && etat.recue._id === String(x._id);
          var l = el('<button type="button" class="choix-ligne" role="radio" aria-checked="' + choisie + '"><span class="choix-ligne__rond" aria-hidden="true"></span>' +
            '<span class="serie__texte"><span class="serie__nom">' + esc(x.name) + '</span><span class="serie__meta">n° ' + esc(x.number) + ' · ' + esc(x.seriesName || x.setNumber || '') +
            (x.quantity ? ' · déjà ×' + x.quantity : '') + '</span></span></button>');
          l.addEventListener('click', function () {
            etat.recue = { _id: String(x._id), name: x.name, number: x.number, versions: x.versions || [] };
            etat.arrive = '';
            [].forEach.call(resultats.children, function (y) { y.setAttribute('aria-checked', String(y === l)); });
            dessiner();
          });
          resultats.appendChild(l);
        });
      }, function (err) { resultats.innerHTML = '<p class="discret">' + esc(err.message) + '</p>'; });
    }

    var bouton = el('<button type="button" class="bouton bouton--large bouton--plein"></button>');
    var confirmer = false;
    bouton.addEventListener('click', function () {
      if (etat.kind === 'trade' && !etat.recue) { toast('Choisissez la carte reçue en échange.', 'erreur'); champRecherche.focus(); return; }
      var prix = etat.prix.trim() ? Number(etat.prix.replace(',', '.')) : null;
      if (etat.kind === 'sale' && prix !== null && (!isFinite(prix) || prix < 0)) { toast('Prix de vente invalide.', 'erreur'); return; }
      // Premier toucher : relire ; le second écrit.
      if (!confirmer) { confirmer = true; majRecap(); recap.scrollIntoView({ block: 'nearest' }); return; }
      bouton.disabled = true;
      requete('/movements', {
        methode: 'POST',
        corps: {
          kind: etat.kind, outCardId: c.id, inCardId: etat.recue ? etat.recue._id : undefined, quantity: etat.quantity,
          outVersion: etat.part || undefined, inVersion: (etat.kind === 'trade' && etat.arrive) || undefined,
          priceEur: etat.kind === 'sale' ? prix : undefined,
          person: etat.person || undefined, place: etat.place || undefined, note: etat.note || undefined
        }
      }).then(function () {
        sons.jouer('lot');
        toast(NOMS_MOUVEMENT[etat.kind] + ' enregistré' + (etat.kind === 'sale' || etat.kind === 'loss' ? 'e' : '') + ' · annulable dans l’historique');
        setTimeout(function () { location.reload(); }, 700);
      }, function (err) { bouton.disabled = false; confirmer = false; majRecap(); toast(err.message, 'erreur'); });
    });

    function majRecap() {
      var m = MOUVEMENTS.find(function (x) { return x.cle === etat.kind; });
      var q = etat.quantity, ex = q + ' exemplaire' + (q > 1 ? 's' : '');
      var phrase = m.verbe + ' ' + ex + ' de « ' + c.name + ' »' + (etat.part ? ' en ' + etat.part : '');
      if (etat.kind === 'trade') phrase += etat.recue ? ' contre « ' + etat.recue.name + ' »' + (etat.arrive ? ' en ' + etat.arrive : '') + ' (n° ' + etat.recue.number + ')' : ' contre une carte à choisir';
      if (etat.kind === 'sale') {
        var p = etat.prix.trim() ? Number(etat.prix.replace(',', '.')) : 0.1;
        phrase += ' à ' + (isFinite(p) ? eur(p) : '—') + ' l’exemplaire';
      }
      var reste = c.qtyTotale - q;
      recap.innerHTML = '<p>' + esc(phrase) + '.</p><p class="discret">Il vous en restera ' + reste + '.' + (confirmer ? ' Touchez encore pour confirmer.' : '') + '</p>';
      bouton.textContent = confirmer ? 'Confirmer' : 'Vérifier';
      bouton.classList.toggle('bouton--confirmer', confirmer);
    }

    function dessiner() {
      confirmer = false;
      [].forEach.call(genres.children, function (o) { o.setAttribute('aria-checked', String(o.dataset.v === etat.kind)); });
      details.innerHTML = '';
      if (tenus.length > 1) {
        details.appendChild(choixTirage('Quel tirage part', [{ nom: '', texte: 'Un double d’abord' }].concat(tenus.map(function (t) { return { nom: t.nom, texte: t.nom + ' ×' + t.n }; })), etat.part, function (nom) {
          etat.part = nom;
          etat.quantity = 1;
          dessiner();
        }));
      }
      champQte.querySelector('input').max = cedables();
      champQte.querySelector('input').value = etat.quantity;
      if (cedables() > 1) details.appendChild(champQte);
      if (etat.kind === 'trade') {
        details.appendChild(recherche);
        var arrivees = etat.recue ? etat.recue.versions : [];
        if (arrivees.length > 1) {
          details.appendChild(choixTirage('Quel tirage arrive', arrivees.map(function (v) { return { nom: v, texte: v }; }), etat.arrive || arrivees[0], function (nom) { etat.arrive = nom; dessiner(); }));
        }
      }
      if (etat.kind === 'sale') details.appendChild(champPrix);
      details.appendChild(libres);
      majRecap();
    }
    corps.appendChild(el('<section class="section"></section>')).appendChild(bouton);
    dessiner();
    ouvrirFeuille('Céder cette carte', corps);
  }

  /* ───────── Historique : les lots d'ajout et les mouvements, annulables ───────── */
  var fmtJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  function quand(d) { try { return fmtJour.format(new Date(d)); } catch (e) { return ''; } }

  /** « , Reverse » : les tirages d'un côté du mouvement, s'ils ont été dits. */
  function tiragesDe(cote) {
    var noms = ((cote && cote.versions) || []).filter(function (v, i, tous) { return v && tous.indexOf(v) === i; });
    return noms.length ? ', ' + noms.join(', ') : '';
  }

  function historique(onglet) {
    var corps = el('<div class="reglages"></div>');
    var onglets = el('<div class="puces" role="tablist" aria-label="Historique"><button type="button" class="puce" role="tab" data-v="ajouts">Ajouts</button><button type="button" class="puce" role="tab" data-v="mouvements">Échanges et sorties</button></div>');
    var zone = el('<div class="historique" aria-live="polite"></div>');
    var tete = el('<section class="section"></section>');
    tete.appendChild(onglets);
    corps.appendChild(tete);
    corps.appendChild(zone);
    var actif = onglet === 'mouvements' ? 'mouvements' : 'ajouts';
    [].forEach.call(onglets.children, function (o) { o.addEventListener('click', function () { actif = o.dataset.v; charger(); }); });

    function annuler(bouton, url, question, fait) {
      if (bouton.dataset.sur !== '1') { bouton.dataset.sur = '1'; bouton.textContent = question; bouton.classList.add('bouton--confirmer'); return; }
      bouton.disabled = true;
      requete(url, { methode: 'DELETE' }).then(function () {
        toast(fait);
        setTimeout(function () { location.reload(); }, 700);
      }, function (err) { bouton.disabled = false; toast(err.message, 'erreur'); });
    }

    function charger() {
      [].forEach.call(onglets.children, function (o) { o.setAttribute('aria-selected', String(o.dataset.v === actif)); });
      zone.innerHTML = '<section class="section"><p class="discret">Chargement…</p></section>';
      if (actif === 'ajouts') {
        requete('/collection/batches?limit=30').then(function (r) {
          zone.innerHTML = '';
          var s = el('<section class="section"><p class="discret">Chaque lot validé, du plus récent au plus ancien. Annuler un lot retire ses exemplaires.</p><div class="series"></div></section>');
          var l = s.querySelector('.series');
          if (!r.data.length) l.appendChild(el('<p class="discret">Aucun lot pour l’instant.</p>'));
          r.data.forEach(function (b) {
            var noms = (b.lines || []).slice(0, 4).map(function (x) { return (x.card && x.card.name) || ''; }).filter(Boolean).join(', ');
            var t = b.totals || {};
            var ligne = el('<div class="serie serie--fixe serie--colonne"><span class="serie__texte"><span class="serie__nom">' + esc(quand(b.createdAt)) + '</span>' +
              '<span class="serie__meta">' + (t.lines || 0) + ' carte' + (t.lines > 1 ? 's' : '') + ' · ' + (t.copies || 0) + ' exemplaire' + (t.copies > 1 ? 's' : '') +
              (t.newCards ? ' · ' + t.newCards + ' nouvelle' + (t.newCards > 1 ? 's' : '') : '') + ' · ' + eur(t.valueEur) + '</span>' +
              (noms ? '<span class="serie__meta">' + esc(noms) + ((b.lines || []).length > 4 ? '…' : '') + '</span>' : '') + '</span>' +
              '<button type="button" class="bouton bouton--petit">Annuler le lot</button></div>');
            var bt = ligne.querySelector('button');
            bt.addEventListener('click', function () { annuler(bt, '/collection/batches/' + b._id, 'Retirer ses ' + (t.copies || 0) + ' exemplaires ?', 'Lot annulé'); });
            l.appendChild(ligne);
          });
          zone.appendChild(s);
        }, function (err) { zone.innerHTML = '<section class="section"><p class="discret">' + esc(err.message) + '</p></section>'; });
      } else {
        requete('/movements?limit=50').then(function (r) {
          zone.innerHTML = '';
          var tot = (r.totals || []).map(function (t) { return t.label + ' : ' + t.cartes + (t.kind === 'sale' ? ' (' + eur(t.encaisseEur) + ')' : ''); }).join(' · ');
          var s = el('<section class="section"><p class="discret">' + (tot ? esc(tot) : 'Échanges, dons, ventes et pertes.') + ' Annuler remet la collection comme avant.</p><div class="series"></div></section>');
          var l = s.querySelector('.series');
          if (!r.data.length) l.appendChild(el('<p class="discret">Aucun mouvement pour l’instant. Ouvrez une carte, puis « Céder ».</p>'));
          r.data.forEach(function (m) {
            var sortie = m.out && m.out.card ? m.out.card : {};
            var entree = m.in && m.in.card ? m.in.card : null;
            var texte = (NOMS_MOUVEMENT[m.kind] || m.kind) + ' · ' + (m.out ? m.out.quantity : 1) + ' × ' + (sortie.name || '') + ' (n° ' + (sortie.number || '') + tiragesDe(m.out) + ')' +
              (entree ? ' contre ' + entree.name + ' (n° ' + entree.number + tiragesDe(m.in) + ')' : '');
            var meta = [quand(m.at), m.person, m.place, m.kind === 'sale' && m.priceEur !== null ? eur(m.priceEur) + ' l’exemplaire' : null, m.note].filter(Boolean).join(' · ');
            var ligne = el('<div class="serie serie--fixe serie--colonne' + (m.cancelled ? ' serie--annulee' : '') + '"><span class="serie__texte"><span class="serie__nom">' + esc(texte) + '</span>' +
              '<span class="serie__meta">' + esc(meta) + (m.cancelled ? ' · annulé' : '') + '</span></span>' +
              (m.cancelled ? '' : '<button type="button" class="bouton bouton--petit">Annuler</button>') + '</div>');
            var bt = ligne.querySelector('button');
            if (bt) bt.addEventListener('click', function () { annuler(bt, '/movements/' + m._id, 'Remettre comme avant ?', 'Mouvement annulé'); });
            l.appendChild(ligne);
          });
          zone.appendChild(s);
        }, function (err) { zone.innerHTML = '<section class="section"><p class="discret">' + esc(err.message) + '</p></section>'; });
      }
    }
    charger();
    ouvrirFeuille('Historique', corps);
  }

  function blocCatalogue(onSuivie) {
    var b = el('<div class="catalogue"><label class="champ"><span>Chercher une série</span>' +
      '<input type="search" inputmode="search" autocomplete="off" placeholder="Nom, code ou numéro"></label><div class="catalogue__liste" aria-live="polite"></div></div>');
    var champ = b.querySelector('input');
    var liste = b.querySelector('.catalogue__liste');
    var minuteur = null;
    function charger() {
      liste.innerHTML = '<p class="discret">Chargement…</p>';
      var q = champ.value.trim();
      requete('/series?limit=30' + (q ? '&q=' + encodeURIComponent(q) : '')).then(function (r) {
        if (!r.data.length) { liste.innerHTML = '<p class="discret">Aucune série' + (q ? ' pour « ' + esc(q) + ' »' : ' dans cette collection') + '.</p>'; return; }
        liste.innerHTML = '';
        r.data.forEach(function (s) {
          var ligne = el('<div class="catalogue__ligne"><span class="serie__texte"><span class="serie__nom">' + esc(s.name) + '</span>' +
            '<span class="serie__meta">' + esc(s.code || s.setNumber) + ' · ' + (s.totalCards || 0) + ' cartes' + (s.custom ? ' · privée' : '') + '</span></span>' +
            '<button type="button" class="bouton bouton--petit' + (s.tracked ? '' : ' bouton--plein') + '">' + (s.tracked ? 'Suivie' : 'Suivre') + '</button></div>');
          var bouton = ligne.querySelector('button');
          bouton.setAttribute('aria-pressed', String(!!s.tracked));
          bouton.addEventListener('click', function () {
            bouton.disabled = true;
            requete('/series/' + s._id, { methode: 'PATCH', corps: { tracked: !s.tracked } }).then(function () {
              s.tracked = !s.tracked;
              bouton.textContent = s.tracked ? 'Suivie' : 'Suivre';
              bouton.classList.toggle('bouton--plein', !s.tracked);
              bouton.setAttribute('aria-pressed', String(s.tracked));
              bouton.disabled = false;
              toast(s.tracked ? '« ' + s.name + ' » rejoint vos séries' : '« ' + s.name + ' » n’est plus suivie');
              if (onSuivie) onSuivie(s);
            }, function (err) { bouton.disabled = false; toast(err.message, 'erreur'); });
          });
          liste.appendChild(ligne);
        });
      }, function (err) { liste.innerHTML = '<p class="discret">' + esc(err.message) + '</p>'; });
    }
    champ.addEventListener('input', function () { clearTimeout(minuteur); minuteur = setTimeout(charger, 280); });
    charger();
    return b;
  }

  function blocCollections(categories) {
    var b = el('<div class="collections"></div>');
    var suivies = categories.filter(function (c) { return c.followed; });
    var autres = categories.filter(function (c) { return !c.followed; });
    var puces = el('<div class="puces" role="radiogroup" aria-label="Collection affichée"></div>');
    suivies.forEach(function (c) {
      var actif = String(c._id) === String(categorieActive);
      var p = el('<button type="button" class="puce" role="radio" aria-checked="' + actif + '">' + esc(c.icon ? c.icon + ' ' : '') + esc(c.name) +
        (c.publisher ? '<small class="puce__editeur">' + esc(c.publisher) + '</small>' : '') + '</button>');
      p.addEventListener('click', function () {
        if (actif) return;
        mettreAJourCompte({ activeCategoryId: String(c._id) }).then(function () { location.replace(location.pathname + '#/accueil'); location.reload(); }, function (e) { toast(e.message, 'erreur'); });
      });
      puces.appendChild(p);
    });
    b.appendChild(puces);
    if (autres.length) {
      var titre = el('<p class="sous-titre">Ajouter une collection</p>');
      b.appendChild(titre);
      autres.forEach(function (c) {
        var l = el('<div class="catalogue__ligne"><span class="serie__texte"><span class="serie__nom">' + esc(c.icon ? c.icon + ' ' : '') + esc(c.name) + '</span>' +
          '<span class="serie__meta">' + (c.publisher ? esc(c.publisher) + ' · ' : '') + (c.series ? c.series + ' série' + (c.series > 1 ? 's' : '') : 'bientôt des séries') + '</span></span><button type="button" class="bouton bouton--petit bouton--plein">Ajouter</button></div>');
        l.querySelector('button').addEventListener('click', function () {
          var ids = (utilisateur.categoryIds || []).map(String).concat(String(c._id));
          mettreAJourCompte({ categoryIds: ids, activeCategoryId: String(c._id) }).then(function () {
            location.replace(location.pathname + '#/accueil'); location.reload();
          }, function (e) { toast(e.message, 'erreur'); });
        });
        b.appendChild(l);
      });
    }
    return b;
  }

  function reglages(section) {
    var themeActif = themeCourant() || THEME_PAR_DEFAUT;
    var K = window.KIBOTOS;
    var corps = el('<div class="reglages"></div>');

    if (boutiqueOuverte()) {
      var sEco = el('<section class="section" id="kb-boutique"><h3>Diamants et boutique</h3><p class="discret">' + fmtNb.format(economie.diamonds) + (economie.diamonds > 1 ? ' diamants' : ' diamant') +
        (economie.vip.active ? ' · VIP' : '') + '. Classeurs, jours VIP et scans.</p><button type="button" class="bouton bouton--large">Ouvrir la boutique</button></section>');
      sEco.querySelector('button').addEventListener('click', boutique);
      corps.appendChild(sEco);
    }

    var sThemes = el('<section class="section" id="kb-themes"><h3>Thème</h3><p class="discret">Sept façons de tenir la même collection. Le changement est immédiat ; vos cartes ne bougent pas.</p></section>');
    sThemes.appendChild(blocThemes(themeActif));
    corps.appendChild(sThemes);

    var sSons = el('<section class="section" id="kb-sons"><h3>Sons et vibrations</h3><p class="discret">Chaque thème a ses sons. 0 % : silence.</p></section>');
    sSons.appendChild(blocSons());
    corps.appendChild(sSons);

    var sPose = el('<section class="section"><h3>Quand je tourne le téléphone</h3><p class="discret">Devant un classeur : couché, deux pages ; debout, une page. L’icône du classeur passe de l’un à l’autre à tout moment.</p><div class="puces" role="radiogroup" aria-label="Quand je tourne le téléphone"></div></section>');
    [['auto', 'Suivre le téléphone'], ['couche', 'Toujours deux pages'], ['debout', 'Toujours une page']].forEach(function (o) {
      var p = el('<button type="button" class="puce" role="radio">' + o[1] + '</button>');
      p.addEventListener('click', function () { window.KB.pose.preferer(o[0]); majPose(); });
      sPose.lastChild.appendChild(p);
      p.dataset.v = o[0];
    });
    function majPose() { [].forEach.call(sPose.lastChild.children, function (p) { p.setAttribute('aria-checked', String(p.dataset.v === window.KB.pose.preference())); }); }
    if (window.KB.pose) { majPose(); corps.appendChild(sPose); }

    if (lecteur.natif()) {
      var sLecteur = el('<section class="section" id="kb-lecteur"><h3>Lecteur de cartes</h3></section>');
      corps.appendChild(sLecteur);
      chargerPartie('accord', '').then(function () { sLecteur.appendChild(window.KBAccord.bloc()); }, function () { sLecteur.remove(); });
    }

    var sSeries = el('<section class="section" id="kb-series"><h3>Série affichée</h3></section>');
    if (K && K.series && K.series.length) {
      var listeSeries = el('<div class="series"></div>');
      K.series.forEach(function (s) { listeSeries.appendChild(ligneSerie(s, s.id === K.currentSeriesId)); });
      sSeries.appendChild(listeSeries);
    }
    var deplier = el('<details class="deplier"' + (section === 'catalogue' ? ' open' : '') + '><summary>Suivre d’autres séries</summary></details>');
    var catalogueCharge = false;
    function chargerCatalogue() {
      if (catalogueCharge) return;
      catalogueCharge = true;
      deplier.appendChild(blocCatalogue(function () { deplier.dataset.change = '1'; }));
    }
    deplier.addEventListener('toggle', function () { if (deplier.open) chargerCatalogue(); });
    if (section === 'catalogue') chargerCatalogue();
    sSeries.appendChild(deplier);
    corps.appendChild(sSeries);

    if (K && K.mesClasseurs && K.mesClasseurs.length) {
      var sClasseurs = el('<section class="section" id="kb-classeurs"><h3>Couvertures des classeurs</h3></section>');
      sClasseurs.appendChild(blocClasseurs(K));
      corps.appendChild(sClasseurs);
    }

    var sColl = el('<section class="section" id="kb-collections"><h3>Collection</h3><p class="discret">Chargement…</p></section>');
    corps.appendChild(sColl);
    requete('/categories').then(function (r) {
      sColl.querySelector('.discret').remove();
      sColl.appendChild(blocCollections(r.data));
    }, function (e) { sColl.querySelector('.discret').textContent = e.message; });

    var sHisto = el('<section class="section" id="kb-historique"><h3>Historique</h3><p class="discret">Vos lots d’ajout, vos échanges, dons, ventes et pertes : chacun s’annule.</p>' +
      '<button type="button" class="bouton bouton--large">Ouvrir l’historique</button></section>');
    sHisto.querySelector('button').addEventListener('click', function () { historique(); });
    corps.appendChild(sHisto);

    var sCompte = el('<section class="section"><h3>Compte</h3>' +
      '<div class="compte"><span class="avatar" aria-hidden="true">' + esc((utilisateur.displayName || utilisateur.username).slice(0, 1).toUpperCase()) + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(utilisateur.displayName) + '</span><span class="serie__meta">@' + esc(utilisateur.username) + '</span></span></div>' +
      '<button type="button" class="bouton bouton--large">Se déconnecter</button>' +
      '<button type="button" class="bouton bouton--large bouton--effacer">Supprimer mon compte</button></section>');
    sCompte.querySelector('button').addEventListener('click', deconnecter);
    sCompte.querySelector('.bouton--effacer').addEventListener('click', function () {
      chargerPartie('compte', 'Cette page n’a pas pu se charger').then(function () { window.KBCompte.supprimer(utilisateur); }, function (e) { toast(e.message, 'erreur'); });
    });
    corps.appendChild(sCompte);

    var sApropos = el('<section class="section"><h3>À propos</h3>' +
      '<p class="discret">Kibôtos mobile ' + VERSION + (natif ? ' · serveur ' + esc(serveur()) : '') + '</p>' +
      '<p class="discret kb-version-serveur" hidden></p>' +
      '<p class="discret">L’inventaire, l’import et les sauvegardes sont dans la version complète, sur ordinateur.</p>' +
      '<button type="button" class="bouton bouton--large bouton--licences">Licences des logiciels et des polices</button></section>');
    corps.appendChild(sApropos);
    sApropos.querySelector('.bouton--licences').addEventListener('click', function () {
      chargerPartie('licences', 'Les licences n’ont pas pu se charger').then(function () { return window.KBLicences.ouvrir(); }).catch(function (e) { toast(e.message, 'erreur'); });
    });
    // Une application plus récente que son serveur (ou l'inverse) se voit ici.
    requete('/health').then(function (r) {
      if (!r || !r.version) return;
      var p = sApropos.querySelector('.kb-version-serveur');
      p.textContent = 'Serveur Kibôtos ' + r.version + (r.version === VERSION ? '' : ' — différente de l’application');
      p.hidden = false;
    }, function () {});

    // Une série suivie ou retirée change l'étagère : on la recharge à la fermeture.
    ouvrirFeuille('Réglages', corps, { aLaFermeture: function () { if (deplier.dataset.change) location.reload(); } });
    // Venu de « Catalogue des séries » : la liste est sous les thèmes, on y descend.
    if (section === 'catalogue') requestAnimationFrame(function () { deplier.scrollIntoView({ block: 'start' }); });
    if (section && section !== 'catalogue') {
      var cible = corps.querySelector('#kb-' + section);
      if (cible) setTimeout(function () { cible.scrollIntoView({ block: 'start' }); }, 50);
    }
  }

  /**
   * Une entrée du menu qui n'existe que dans la version complète.
   */
  function indisponible(nom) {
    var corps = el('<div class="reglages"><p>« ' + esc(nom) + ' » n’est pas encore dans l’application mobile. ' +
      'Vous le trouverez dans la version complète de Kibôtos, sur ordinateur.</p></div>');
    ouvrirFeuille(nom, corps);
  }

  /** Aucune série suivie : rien à montrer tant qu'on n'en a pas choisi une. */
  function sansSerie() {
    var corps = el('<div class="reglages"><p>Choisissez au moins une série à suivre : son classeur, ses cartes et son tableau de bord apparaîtront ici.</p></div>');
    corps.appendChild(blocCatalogue(function () {
      var b = corps.querySelector('.bouton--continuer');
      if (!b) {
        b = el('<button type="button" class="bouton bouton--large bouton--plein bouton--continuer">Continuer</button>');
        b.addEventListener('click', function () { location.replace(location.pathname + '#/series'); location.reload(); });
        corps.appendChild(b);
      }
    }));
    var lien = el('<button type="button" class="bouton bouton--large">Réglages et compte</button>');
    lien.addEventListener('click', function () { reglages(); });
    corps.appendChild(lien);
    ouvrirFeuille('Aucune série suivie', corps, { fixe: true });
  }

  /* ───────── Démarrage d'un thème ───────── */
  function demarrerTheme(themeId) {
    ecrire(CLE.theme, themeId);
    montrerVoile(themeId);
    function essayer() {
      var rate = 'L’application n’a pas pu se charger';
      Promise.all([moi(), chargerPartie('regles', rate)]).then(function (r) {
        if (!(r[0].categoryIds || []).length) { location.replace(RACINE + 'index.html'); return null; }
        return Promise.all([chargerDonnees(), chargerPartie('classeur', rate), chargerPartie('livre/pose', rate)]).then(function (x) { return x[0]; });
      }).then(function (r) {
        if (!r) return;
        if (r.vide) {
          window.KIBOTOS = null;
          cacherVoile();
          sansSerie();
          return;
        }
        window.KIBOTOS = r.kibotos;
        var s = document.createElement('script');
        s.src = 'app.js';
        s.onload = function () { cacherVoile(); bandeauNiveau(r.kibotos); connexionDuJour(); window.dispatchEvent(new Event('kb-theme-pret')); };
        s.onerror = function () { voileErreur('Le thème n’a pas pu se charger.', function () { location.reload(); }); };
        document.body.appendChild(s);
      }).catch(function (err) {
        if (err.statut === 401) { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); return; }
        voileErreur(err.message, function () { location.reload(); }, !err.statut);
      });
    }
    if (natif && (!serveur() || !lire(CLE.jeton))) { location.replace(RACINE + 'index.html'); return; }
    essayer();
  }

  /* Ce que les thèmes délèguent au noyau, par un attribut posé dans leur menu :
       data-kb="reglages" · "catalogue" · "serie:<id>" · "classeur:<id>:<n>" · "indispo:<nom>"
                · "couvertures" (Réglages, couvertures des classeurs) · "couverture:<id>:<n>" (un classeur)
                · "retour" (de la fiche d'une carte à la page d'où on l'a ouverte, KB.retourFiche())
                · "livre" (le grand classeur, deux pages, téléphone couché)
                · "verifier" (la caméra dit si l'on a la carte, sans rien ajouter)
                · "carnet" (le carnet d'échange : ce que je cherche, ce que j'échange)
                · "tous-les-classeurs" (le mur : tous d'un coup, par emplacement)
                · "reglages-classeur" (format, pochettes vides, accueil) · "choisir-classeur" (accueil)
                · "ceder:<index>" (échanger, donner, vendre, perdue) · "historique" (lots et mouvements)
                · "boutique" (diamants, VIP, scans, classeurs)
                · "objectifs" (set principal, master set… et ce qui manque) · "tirages:<index>" (reverse, tampon…)
                · "tirage-lot:<index>" (le tirage d'une ligne du lot en cours)
                · "favori:<cle>" (le cœur d'un classeur de la bibliothèque).
     Intercepté avant les gestionnaires du thème, qui n'ont rien à en savoir. */
  document.addEventListener('click', function (e) {
    var cible = e.target.closest && e.target.closest('[data-kb]');
    if (!cible) return;
    e.preventDefault();
    e.stopPropagation();
    // Dans un rayon, un livre de côté vient d'abord au centre ; un clic de clavier ou de lecteur d'écran ouvre.
    var livre = cible.closest('[data-kb-livre]');
    if (livre && livre.kbRayon && e.detail && !livre.kbRayon.estCentre(livre)) { livre.kbRayon.aller(livre); return; }
    aller(cible.getAttribute('data-kb'), cible);
  }, true);

  /** Les mêmes codes, appelés par un thème qui doit d'abord refermer son menu. */
  function aller(v, cible) {
    if (v === 'camera') lecteur.ouvrir(cible);
    else if (v === 'verifier') lecteur.verifier();
    else if (v === 'carnet') carnet.ouvrir();
    else if (v === 'tous-les-classeurs') mur.ouvrir();
    else if (v === 'reglages') reglages();
    else if (v === 'catalogue') reglages('catalogue');
    else if (v.indexOf('serie:') === 0) ouvrirSerie(v.slice(6));
    else if (v.indexOf('classeur:') === 0) { var p = v.split(':'); ouvrirClasseur(p[1], p[2]); }
    else if (v === 'couvertures') reglages('classeurs');
    else if (v.indexOf('couverture:') === 0) { var q = v.split(':'); habiller(q[1], q[2]); }
    else if (v.indexOf('indispo:') === 0) indisponible(v.slice(8));
    else if (v === 'reglages-classeur') reglagesClasseur();
    else if (v === 'choisir-classeur') choisirClasseur();
    else if (v === 'livre') livre.ouvrir({ seul: true, pose: 'couche' });
    else if (v.indexOf('ceder:') === 0) ceder(v.slice(6));
    else if (v === 'historique') historique();
    else if (v === 'boutique') boutique();
    else if (v === 'objectifs') feuilleObjectifs();
    else if (v.indexOf('favori:') === 0) bibliotheque.favori(v.slice(7));
    else if (v.indexOf('tirages:') === 0) feuilleTirages(v.slice(8));
    else if (v.indexOf('tirage-lot:') === 0) { var l = lotTirages.ligne(carte(v.slice(11))); if (l) lotTirages.suivant(l); }
    else if (v === 'retour') revenir();
  }

  /* — Le grand classeur (kb/livre/) : pose.js vient avec le thème, le reste à la première ouverture. — */
  var livre = {
    /** { seul : se referme quand le téléphone se redresse, pose : 'couche' | 'debout', page, ranger } */
    ouvrir: function (options) {
      if (!window.KIBOTOS || livre.ouvert()) return Promise.resolve();
      return Promise.all(['tourner', 'carte', 'volets', 'ranger', 'livre'].map(function (n) { return chargerPartie('livre/' + n, 'Le grand classeur n’a pas pu se charger'); }))
        .then(function () { window.KBLivre.ouvrir(options); }).catch(function (e) { toast(e.message, 'erreur'); });
    },
    ouvert: function () { return !!window.KBLivre && window.KBLivre.ouvert(); },
    retour: function () { return !!window.KBLivre && window.KBLivre.retour(); }
  };
  /* — Le mur (kb/mur/) : tous les classeurs, là où ils sont rangés. — */
  var mur = {
    /** { recherche : le clavier s'ouvre } */
    ouvrir: function (options) {
      if (!window.KIBOTOS) return Promise.resolve();
      return Promise.all(['regles', 'mur/mur'].map(function (n) { return chargerPartie(n, 'Vos classeurs n’ont pas pu se charger'); }))
        .then(function () { return window.KBMur.ouvrir(options); }).catch(function (e) { toast(e.message, 'erreur'); });
    },
    retour: function () { return !!window.KBMur && window.KBMur.retour(); },
    /** Le bouton qui y mène, aux classes du thème ; rien tant qu'un rayon se parcourt d'un geste. */
    bouton: function (classe, icone) {
      if (window.KIBOTOS.mesClasseurs.length <= 6) return '';
      return '<button type="button" class="' + classe + '" data-kb="tous-les-classeurs" aria-haspopup="dialog" aria-label="Voir tous les classeurs">' +
        '<svg class="' + icone + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h4.5v6.5H4zM10 4h4.5v6.5H10zM16 4h4v6.5h-4zM4 13.5h4.5V20H4zM10 13.5h4.5V20H10zM16 13.5h4V20h-4z"/></svg></button>';
    }
  };
  /** Des classeurs réglés d'un coup (PATCH /series/binders) : les séries en mémoire suivent. */
  function classeursRegles(liste, format) {
    var K = window.KIBOTOS;
    liste.forEach(function (x) {
      var s = K.series.find(function (y) { return y.id === String(x.id); });
      if (!s) return;
      if (x.level > 1) s.binders[x.level] = x.binder; else s.binder = x.binder;
      // Le classeur affiché a changé de pages : le thème les a déjà comptées.
      if (format && s.id === K.currentSeriesId) perime = true;
    });
  }
  /* — Le carnet d'échange (kb/carnet/) : ce que je cherche, ce que j'échange, même sans réseau. — */
  var carnet = {
    /** { onglet : 'cherche' | 'echange' | 'tout', recherche : le clavier s'ouvre } */
    ouvrir: function (options) { return avecCarnet(function (C) { C.ouvrir(options || {}); }); },
    /** Noter un échange où cette carte part, ou arrive ; `apres` : où revenir ensuite. */
    echanger: function (c, apres) { return avecCarnet(function (C) { C.echanger(c, apres); }); },
    retour: function () { return !!window.KBCarnet && window.KBCarnet.retour(); }
  };
  function avecCarnet(faire) {
    var rate = 'Le carnet d’échange n’a pas pu se charger';
    return Promise.all(['regles', 'carnet/monde', 'carnet/echange', 'carnet/carnet'].map(function (n) { return chargerPartie(n, rate); }))
      .then(function () { faire(window.KBCarnet); }).catch(function (e) { toast(e.message, 'erreur'); });
  }
  /** Les barres du système s'effacent devant un classeur couché. */
  function barres(visibles) {
    if (!Barres || !Barres.show) return;
    Barres[visibles ? 'show' : 'hide']({}).catch(function () {});
    ajusterBarres(livre.ouvert() ? 'DARK' : undefined);
  }
  /** Les feuilles du noyau suivent le grand classeur quand il s'est tourné sans l'écran. */
  function tournerSysteme(angle, L, H) {
    couche();
    hote.style.cssText = angle ? 'position:fixed;left:0;top:0;z-index:2147483000;transform-origin:0 0;width:' + L + 'px;height:' + H + 'px;transform:' + window.KB.pose.tourne(L, H) + ';pointer-events:none' : '';
  }

  /* — Lecteur de cartes par la caméra (mobile/LECTEUR.md) —
     Son code (kb/lecteur.js) et son moteur ne se chargent qu'au premier usage.
     Un thème branche son lot sur l'écran d'ajout :
       KB.lecteur.brancher({ ajouter(carte) → 'plein' si le lot est plein, retirer(carte), valider(),
                             ligne(carte) → sa ligne du lot, pour le tirage })
     et pose data-kb-champ sur son champ de saisie, data-kb="camera" sur son bouton. */
  var lecteurRappels = null, lecteurModule = null;
  function chargerLecteur() {
    return chargerPartie('lecteur', 'Le lecteur de cartes n’a pas pu se charger').then(function () {
      lecteurModule = window.KBLecteur;
      return lecteurModule;
    });
  }
  /** Sans la caméra, le numéro se tape : le curseur va dans le champ. */
  function versLeChamp() {
    var champ = document.querySelector('[data-kb-champ]');
    var saisie = champ && (champ.matches('input') ? champ : champ.querySelector('input'));
    if (saisie) saisie.focus();
  }
  var lecteur = {
    brancher: function (rappels) { lecteurRappels = rappels; },
    rappels: function () { return lecteurRappels; },
    /** La caméra et le moteur de l'APK (KbCameraPlugin, ML Kit), ou null dans un navigateur. */
    natif: function () {
      var C = window.Capacitor;
      return KB.natif && C && C.Plugins && C.Plugins.KbCamera && typeof C.isPluginAvailable === 'function' && C.isPluginAvailable('KbCamera') ? C.Plugins.KbCamera : null;
    },
    /** L'accord donné aux mesures de ML Kit : true, false, ou null tant que rien n'est répondu. */
    accord: function () { var v = lire(CLE.accord); return v === null ? null : v === 'oui'; },
    accorder: function (oui) { ecrire(CLE.accord, oui ? 'oui' : 'non'); },
    /** `mode` : « verifier » dit si l'on a la carte, sans rien ajouter ; sinon, la carte entre dans le lot. */
    ouvrir: function (depuis, mode) {
      var auClavier = mode === 'verifier' ? function () { carnet.ouvrir({ onglet: 'tout', recherche: true }); } : versLeChamp;
      var accord = lecteur.natif() ? lecteur.accord() : true;
      if (accord === null) {
        chargerPartie('accord', 'Le lecteur de cartes n’a pas pu se charger').then(function () {
          window.KBAccord.demander(function (oui) { if (oui) lecteur.ouvrir(depuis, mode); else auClavier(); });
        }, function (e) { toast(e.message, 'erreur'); });
        return;
      }
      if (!accord) { toast('Caméra refusée : vous la rouvrez dans les Réglages.'); auClavier(); return; }
      chargerLecteur().then(function (m) { m.ouvrir(depuis, mode); }, function (e) { toast(e.message, 'erreur'); });
    },
    verifier: function () { lecteur.ouvrir(null, 'verifier'); },
    /** De n'importe quel écran : celui d'ajout, puis la caméra. */
    ajouter: function () {
      location.hash = '#/ajout';
      var essais = 0;
      (function attendre() {
        if (lecteurRappels && document.querySelector('[data-kb-champ]')) lecteur.ouvrir();
        else if (essais++ < 20) setTimeout(attendre, 100);
      })();
    },
    fermer: function () { return lecteurModule ? lecteurModule.fermer() : false; },
    actif: function () { return !!(lecteurModule && lecteurModule.actif()); }
  };

  /* — Barres du système (application native) —
     Les sept thèmes vont du papier clair à l'écran noir, et mer change de fond
     avec la profondeur : on lit la couleur peinte en haut de l'écran et l'on
     choisit des icônes claires ou sombres en conséquence. */
  var Barres = natif && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars;
  function rgbDe(c) {
    var m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
    if (!m || (m[4] !== undefined && Number(m[4]) < 0.5)) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  // Un fond en dégradé (le grand large de mer) : sa première couleur opaque.
  function couleurDuDegrade(image) {
    if (!image || image.indexOf('gradient(') < 0) return null;
    var couleurs = image.match(/rgba?\([^)]*\)/g) || [];
    for (var i = 0; i < couleurs.length; i++) {
      var rgb = rgbDe(couleurs[i]);
      if (rgb) return rgb;
    }
    return null;
  }
  function fondEnHaut() {
    var pile = document.elementsFromPoint(Math.round(window.innerWidth / 2), 2);
    for (var i = 0; i < pile.length; i++) {
      if (pile[i] === hote) continue;
      var st = getComputedStyle(pile[i]);
      var rgb = rgbDe(st.backgroundColor) || couleurDuDegrade(st.backgroundImage);
      if (rgb) return rgb;
    }
    var h = themeInfo(themeCourant()).fond.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  var barresMinuteur = null;
  function ajusterBarres(style) {
    if (!Barres || !Barres.setStyle) return;
    clearTimeout(barresMinuteur);
    barresMinuteur = setTimeout(function () {
      var choix = style;
      if (!choix) {
        var c = feuilleOuverte || voile ? null : fondEnHaut();
        choix = !c || (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 < 0.55 ? 'DARK' : 'LIGHT';
      }
      Barres.setStyle({ style: choix }).catch(function () {});
    }, style ? 0 : 320);
  }
  if (Barres) {
    window.addEventListener('hashchange', function () { ajusterBarres(); });
    window.addEventListener('load', function () { ajusterBarres(); });
  }

  /* — Combien de cartes détenues 1 fois, 2 fois… —
     Une barre par quantité ne tient plus quand une carte est détenue 285 fois : au-delà
     de 8, on groupe par tranches (5–9, 10–19, 20–49…), les mêmes dans les sept thèmes. */
  var TRANCHES = [1, 2, 3, 4, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  function repartition(cartes) {
    var qtes = (cartes || (window.KIBOTOS && window.KIBOTOS.cards) || []).map(function (c) { return c.qty || 0; }).filter(function (q) { return q > 0; });
    var max = qtes.reduce(function (m, q) { return Math.max(m, q); }, 0);
    var bornes = [];
    if (max <= 8) for (var q = 1; q <= Math.max(max, 1); q++) bornes.push([q, q]);
    else {
      for (var i = 0; i < TRANCHES.length && TRANCHES[i] <= max; i++) bornes.push([TRANCHES[i], (TRANCHES[i + 1] || Infinity) - 1]);
      // La dernière tranche reste ouverte : « 200+ » plutôt que « 200–499 » quand le maximum est 285.
      bornes[bornes.length - 1][1] = Infinity;
    }
    return bornes.map(function (b) {
      var n = qtes.filter(function (x) { return x >= b[0] && x <= b[1]; }).length;
      var seul = b[0] === b[1], fin = b[1] === Infinity;
      return {
        min: b[0], max: b[1], n: n,
        court: seul ? String(b[0]) : fin ? b[0] + '+' : b[0] + '–' + b[1],
        long: seul ? b[0] + (b[0] > 1 ? ' exemplaires' : ' exemplaire') : fin ? b[0] + ' exemplaires et plus' : b[0] + ' à ' + b[1] + ' exemplaires'
      };
    });
  }

  /* — Sons et vibrations —
     Chaque thème a sa voix, synthétisée par le téléphone : aucun fichier, rien à
     télécharger. Réglés dans les Réglages : volume, quand jouer, vibrer ou non. */
  var CLE_VOLUME = 'kb.son.volume', CLE_QUAND = 'kb.son.quand', CLE_VIBRER = 'kb.vibration';
  var MOMENTS = [
    { cle: 'page', nom: 'Page du classeur tournée', defaut: true },
    { cle: 'ecran', nom: 'Changement d’écran', defaut: false },
    { cle: 'ajout', nom: 'Carte ajoutée', defaut: true },
    { cle: 'lot', nom: 'Lot validé', defaut: true },
    { cle: 'prise', nom: 'Carte prise à la caméra', defaut: true }
  ];
  var VIBRATIONS = { page: 8, ecran: 0, ajout: 18, lot: [20, 60, 30], prise: [14, 45, 22], refus: [45, 40, 45] };
  var sons = (function () {
    var ctx = null, bruitBlanc = null;
    function volume() { var v = parseInt(lire(CLE_VOLUME), 10); return isNaN(v) ? 50 : Math.max(0, Math.min(100, v)); }
    function quand() {
      var q = {};
      try { q = JSON.parse(lire(CLE_QUAND)) || {}; } catch (e) { q = {}; }
      MOMENTS.forEach(function (m) { if (typeof q[m.cle] !== 'boolean') q[m.cle] = m.defaut; });
      q.refus = q.ajout;
      return q;
    }
    function vibrer() { return lire(CLE_VIBRER) !== '0'; }
    function audio() {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      if (!ctx) { try { ctx = new A(); } catch (e) { return null; } }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function bruit(c) {
      if (bruitBlanc) return bruitBlanc;
      bruitBlanc = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = bruitBlanc.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return bruitBlanc;
    }
    // Une note : forme, fréquence de départ et d'arrivée, début, durée, force.
    function ton(c, sortie, o) {
      var t = c.currentTime + (o.t || 0), osc = c.createOscillator(), g = c.createGain();
      osc.type = o.forme || 'sine';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.g || 0.3, t + (o.a || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
      osc.connect(g); g.connect(sortie);
      osc.start(t); osc.stop(t + o.d + 0.02);
    }
    // Un souffle filtré : papier, sable, eau, feu.
    function souffle(c, sortie, o) {
      var t = c.currentTime + (o.t || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = bruit(c);
      f.type = o.filtre || 'bandpass';
      f.frequency.setValueAtTime(o.f, t);
      if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
      f.Q.value = o.q || 1;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.g || 0.3, t + (o.a || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
      src.connect(f); f.connect(g); g.connect(sortie);
      src.start(t, Math.random() * 0.5); src.stop(t + o.d + 0.02);
    }
    // Les voix : pour chaque thème, page, écran, ajout, lot, prise (le déclic du lecteur), refus.
    var VOIX = {
      electrique: {
        page: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 3000, f2: 6000, d: 0.06, g: 0.25 }); ton(c, s, { forme: 'square', f: 1800, f2: 900, d: 0.05, g: 0.08 }); },
        ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 5000, d: 0.025, g: 0.15 }); },
        ajout: function (c, s) { ton(c, s, { forme: 'square', f: 880, f2: 1760, d: 0.08, g: 0.12 }); souffle(c, s, { filtre: 'highpass', f: 4000, d: 0.05, g: 0.15, t: 0.02 }); },
        lot: function (c, s) { [660, 880, 1320].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.09, g: 0.1, t: i * 0.07 }); }); },
        prise: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 6000, d: 0.03, g: 0.3 }); ton(c, s, { forme: 'sawtooth', f: 320, f2: 1900, d: 0.16, g: 0.09, t: 0.04 }); ton(c, s, { forme: 'square', f: 1900, d: 0.07, g: 0.08, t: 0.19 }); },
        refus: function (c, s) { ton(c, s, { forme: 'sawtooth', f: 200, f2: 110, d: 0.18, g: 0.12 }); }
      },
      plante: {
        page: function (c, s) { souffle(c, s, { f: 1500, f2: 3200, q: 0.8, d: 0.18, g: 0.22, a: 0.03 }); },
        ecran: function (c, s) { souffle(c, s, { f: 2200, q: 0.8, d: 0.08, g: 0.12, a: 0.02 }); },
        ajout: function (c, s) { ton(c, s, { forme: 'triangle', f: 560, f2: 380, d: 0.12, g: 0.35 }); ton(c, s, { f: 1120, d: 0.05, g: 0.08 }); },
        lot: function (c, s) { [523, 659, 784].forEach(function (f, i) { ton(c, s, { forme: 'triangle', f: f, d: 0.35, g: 0.25, t: i * 0.09 }); }); },
        prise: function (c, s) { ton(c, s, { forme: 'triangle', f: 440, d: 0.1, g: 0.4 }); ton(c, s, { forme: 'triangle', f: 660, d: 0.22, g: 0.34, t: 0.1 }); souffle(c, s, { f: 2600, q: 0.8, d: 0.14, g: 0.12, a: 0.03, t: 0.06 }); },
        refus: function (c, s) { ton(c, s, { forme: 'triangle', f: 190, f2: 150, d: 0.18, g: 0.3 }); }
      },
      mer: {
        page: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 400, f2: 1400, d: 0.28, g: 0.35, a: 0.08 }); },
        ecran: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 600, f2: 300, d: 0.14, g: 0.2, a: 0.04 }); },
        ajout: function (c, s) { ton(c, s, { f: 280, f2: 950, d: 0.12, g: 0.3, a: 0.01 }); },
        lot: function (c, s) { [0, 0.09, 0.2].forEach(function (t, i) { ton(c, s, { f: 300 + i * 120, f2: 1000 + i * 200, d: 0.1, g: 0.25, t: t }); }); },
        prise: function (c, s) { ton(c, s, { f: 880, d: 0.42, g: 0.28 }); ton(c, s, { f: 880, d: 0.36, g: 0.09, t: 0.2 }); },
        refus: function (c, s) { ton(c, s, { f: 150, f2: 90, d: 0.22, g: 0.3 }); }
      },
      sable: {
        page: function (c, s) { souffle(c, s, { f: 2200, f2: 800, q: 1.4, d: 0.24, g: 0.25, a: 0.05 }); },
        ecran: function (c, s) { souffle(c, s, { f: 1600, q: 1.4, d: 0.1, g: 0.12, a: 0.03 }); },
        ajout: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 700, d: 0.1, g: 0.3 }); ton(c, s, { f: 220, d: 0.12, g: 0.2 }); },
        lot: function (c, s) { [1046, 1318, 1568].forEach(function (f, i) { ton(c, s, { f: f, d: 0.6, g: 0.12, t: i * 0.11 }); }); },
        prise: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 900, d: 0.07, g: 0.35 }); ton(c, s, { f: 784, d: 0.5, g: 0.16, t: 0.06 }); ton(c, s, { f: 1174, d: 0.6, g: 0.1, t: 0.15 }); },
        refus: function (c, s) { ton(c, s, { f: 110, f2: 80, d: 0.2, g: 0.35 }); }
      },
      feu: {
        page: function (c, s) { for (var i = 0; i < 4; i++) souffle(c, s, { filtre: 'highpass', f: 1500 + Math.random() * 2500, d: 0.03, g: 0.2, t: i * 0.035 + Math.random() * 0.02 }); },
        ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 2500, d: 0.03, g: 0.15 }); },
        ajout: function (c, s) { ton(c, s, { f: 1650, d: 0.35, g: 0.12 }); ton(c, s, { f: 2430, d: 0.25, g: 0.07 }); },
        lot: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 300, f2: 2000, d: 0.35, g: 0.3, a: 0.15 }); ton(c, s, { f: 1650, d: 0.4, g: 0.1, t: 0.25 }); },
        prise: function (c, s) { ton(c, s, { f: 990, d: 0.24, g: 0.18 }); ton(c, s, { f: 2210, d: 0.16, g: 0.06 }); souffle(c, s, { filtre: 'highpass', f: 5200, f2: 1800, d: 0.32, g: 0.16, a: 0.04, t: 0.05 }); },
        refus: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 900, f2: 200, d: 0.25, g: 0.25 }); }
      },
      craft: {
        page: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 1200, d: 0.07, g: 0.28 }); souffle(c, s, { filtre: 'highpass', f: 1800, d: 0.09, g: 0.2, t: 0.07 }); },
        ecran: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 1500, d: 0.05, g: 0.15 }); },
        ajout: function (c, s) { souffle(c, s, { filtre: 'lowpass', f: 500, d: 0.08, g: 0.45 }); ton(c, s, { f: 150, f2: 90, d: 0.1, g: 0.3 }); },
        lot: function (c, s) { [0, 0.1].forEach(function (t) { souffle(c, s, { filtre: 'highpass', f: 3000, d: 0.03, g: 0.2, t: t }); }); souffle(c, s, { filtre: 'lowpass', f: 500, d: 0.1, g: 0.45, t: 0.25 }); },
        prise: function (c, s) { souffle(c, s, { filtre: 'highpass', f: 3600, d: 0.03, g: 0.3 }); ton(c, s, { f: 190, f2: 95, d: 0.11, g: 0.4, t: 0.07 }); souffle(c, s, { filtre: 'lowpass', f: 700, d: 0.07, g: 0.45, t: 0.07 }); },
        refus: function (c, s) { for (var i = 0; i < 3; i++) souffle(c, s, { f: 1000 + i * 400, d: 0.05, g: 0.2, t: i * 0.05 }); }
      },
      arcade: {
        page: function (c, s) { ton(c, s, { forme: 'square', f: 1046, d: 0.04, g: 0.1 }); ton(c, s, { forme: 'square', f: 1318, d: 0.05, g: 0.1, t: 0.04 }); },
        ecran: function (c, s) { ton(c, s, { forme: 'square', f: 784, d: 0.03, g: 0.07 }); },
        ajout: function (c, s) { ton(c, s, { forme: 'square', f: 1046, d: 0.06, g: 0.1 }); ton(c, s, { forme: 'square', f: 1568, d: 0.16, g: 0.1, t: 0.06 }); },
        lot: function (c, s) { [523, 659, 784, 1046].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.08, g: 0.1, t: i * 0.07 }); }); },
        prise: function (c, s) { [659, 988, 1318].forEach(function (f, i) { ton(c, s, { forme: 'square', f: f, d: 0.05, g: 0.1, t: i * 0.045 }); }); },
        refus: function (c, s) { ton(c, s, { forme: 'square', f: 330, d: 0.08, g: 0.1 }); ton(c, s, { forme: 'square', f: 165, d: 0.16, g: 0.1, t: 0.08 }); }
      }
    };
    function jouer(moment, essai) {
      var q = quand();
      if (!essai && !q[moment]) return;
      var vol = volume();
      if (VIBRATIONS[moment]) secouer(VIBRATIONS[moment]);
      if (!vol) return;
      var voix = VOIX[themeCourant() || THEME_PAR_DEFAUT] || VOIX.mer;
      if (!voix[moment]) return;
      var c = audio();
      if (!c) return;
      var g = c.createGain();
      // Le curseur suit l'oreille : 50 % sonne à moitié moins fort, pas à −6 dB.
      g.gain.value = Math.pow(vol / 100, 2);
      g.connect(c.destination);
      try { voix[moment](c, g); } catch (e) { /* un son raté ne casse rien */ }
    }
    /** Vibrer sans son, si le collectionneur le veut bien. */
    function secouer(motif) { if (vibrer() && navigator.vibrate) { try { navigator.vibrate(motif); } catch (e) { /* refusé : sans conséquence */ } } }
    return { jouer: jouer, secouer: secouer, volume: volume, quand: quand, vibrer: vibrer };
  })();

  /** Le réglage des sons et vibrations, dans les Réglages. */
  function blocSons() {
    var q = sons.quand();
    var b = el('<div class="sons">' +
      '<label class="son-volume"><span>Volume</span><input type="range" min="0" max="100" step="5" value="' + sons.volume() + '" aria-describedby="kb-volume-val"><output id="kb-volume-val"></output></label>' +
      '<div class="choix">' + MOMENTS.map(function (m) {
        return '<label><input type="checkbox" data-moment="' + m.cle + '"' + (q[m.cle] ? ' checked' : '') + '><span>' + esc(m.nom) + '</span></label>';
      }).join('') + '</div>' +
      '<div class="choix"><label><input type="checkbox" data-vibrer' + (sons.vibrer() ? ' checked' : '') + '><span>Vibrer en même temps</span></label></div>' +
      '<button type="button" class="bouton bouton--large" data-ecouter>Écouter les sons du thème</button>' +
      '</div>');
    var curseur = b.querySelector('input[type=range]'), sortie = b.querySelector('output');
    function dire() { sortie.textContent = curseur.value === '0' ? 'muet' : curseur.value + ' %'; }
    dire();
    curseur.addEventListener('input', function () { ecrire(CLE_VOLUME, curseur.value); dire(); });
    curseur.addEventListener('change', function () { sons.jouer('ajout', true); });
    b.querySelectorAll('[data-moment]').forEach(function (x) {
      x.addEventListener('change', function () {
        var choix = {};
        b.querySelectorAll('[data-moment]').forEach(function (y) { choix[y.dataset.moment] = y.checked; });
        ecrire(CLE_QUAND, JSON.stringify(choix));
        if (x.checked) sons.jouer(x.dataset.moment, true);
      });
    });
    b.querySelector('[data-vibrer]').addEventListener('change', function (e) {
      ecrire(CLE_VIBRER, e.target.checked ? '1' : '0');
      if (e.target.checked && navigator.vibrate) navigator.vibrate(30);
    });
    b.querySelector('[data-ecouter]').addEventListener('click', function () {
      ['page', 'ajout', 'prise', 'lot'].forEach(function (m, i) { setTimeout(function () { sons.jouer(m, true); }, i * 650); });
    });
    return b;
  }

  /* — Le retour d'une fiche de carte : vers la page d'où on l'a ouverte —
     Chaque entrée de l'historique reçoit un numéro (kbId, dans history.state) et retient
     celle d'avant. De la fiche, on remonte cette chaîne jusqu'à la première page qui n'est
     pas une fiche — le classeur, « Mes cartes »… — et on y revient par history.go(-pas) :
     les cartes vues entre-temps (précédente, suivante) ne s'empilent pas sur le retour.
     La chaîne vit dans sessionStorage, pour survivre au rechargement d'un thème. */
  var PARCOURS = 'kb.parcours';
  var HISTORIQUE_MAX = 50;
  var parcours = (function () {
    try { var p = JSON.parse(sessionStorage.getItem(PARCOURS)); if (p && p.e) return p; } catch (e) { /* illisible : on repart */ }
    return { n: 0, e: {}, ici: null, l: history.length };
  })();
  var NOMS_ECRANS = {
    accueil: ['Accueil', 'à l’accueil'], series: ['Mes séries', 'à Mes séries'], classeurs: ['Mes classeurs', 'à Mes classeurs'],
    classeur: ['Classeur', 'au classeur'], cartes: ['Mes cartes', 'à Mes cartes'], ajout: ['Ajouter', 'à l’ajout']
  };
  function estFiche(h) { return /^#\/carte\//.test(h || ''); }
  function ecranDe(h) { return (String(h || '').match(/^#\/([a-z]+)/) || [])[1] || ''; }

  function noterEntree(e) {
    // La page quittée a pu changer d'adresse sans événement (page tournée, filtre) : oldURL fait foi.
    if (e && e.oldURL && parcours.e[parcours.ici]) {
      var i = e.oldURL.indexOf('#');
      parcours.e[parcours.ici][0] = i < 0 ? '' : e.oldURL.slice(i);
    }
    var st = history.state, id = st && st.kbId;
    if (!id || !parcours.e[id]) {
      // Entrée jamais vue : poussée si l'historique s'est allongé, sinon elle en remplace une.
      // Chrome n'en garde que 50 : au plafond, la longueur ne bouge plus, et un changement
      // d'ancre est presque toujours une page de plus (les thèmes remplacent sans événement).
      var pousse = history.length > parcours.l || history.length >= HISTORIQUE_MAX, avant = parcours.e[parcours.ici];
      id = ++parcours.n;
      parcours.e[id] = [location.hash, pousse ? parcours.ici : (avant ? avant[1] : null), location.pathname];
      try { history.replaceState(Object.assign({}, st || {}, { kbId: id }), ''); } catch (x) { /* état refusé : la chaîne s'arrête là */ }
    } else parcours.e[id][0] = location.hash;
    parcours.ici = id;
    parcours.l = history.length;
    var ids = Object.keys(parcours.e);
    if (ids.length > 150) ids.slice(0, ids.length - 100).forEach(function (k) { delete parcours.e[k]; });
    try { sessionStorage.setItem(PARCOURS, JSON.stringify(parcours)); } catch (x) { /* navigation privée pleine : sans conséquence */ }
  }
  noterEntree();
  window.addEventListener('hashchange', noterEntree);
  window.addEventListener('hashchange', function (e) {
    // Un écran de plus, pas une page tournée ni un filtre dans le même écran.
    if (ecranDe(location.hash) !== ecranDe(e.oldURL && e.oldURL.slice(e.oldURL.indexOf('#')))) sons.jouer('ecran');
  });

  /* — Balayer la fiche d'une carte : à gauche la suivante, à droite la précédente —
     Un seul geste pour les sept thèmes. Il touche le bouton du thème
     ([data-kb-carte="suivante|precedente"]) : son animation et sa façon de tenir
     l'historique restent les siennes. Événements tactiles plutôt que pointeurs : le
     navigateur annule un pointeur dès qu'il croit à un défilement. */
  (function () {
    var depart = null;
    function defilantEnLargeur(x) {
      for (; x && x !== document.body; x = x.parentElement) {
        if (x.scrollWidth > x.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
      }
      return false;
    }
    function dialogueOuvert() {
      // Les thèmes gardent menus et feuilles dans la page, cachés : seuls comptent ceux qu'on voit.
      return [].some.call(document.querySelectorAll('[role="dialog"], [aria-modal="true"]'), function (d) {
        if (d.checkVisibility) return d.checkVisibility({ visibilityProperty: true, opacityProperty: true });
        var st = getComputedStyle(d);
        return d.getClientRects().length > 0 && st.visibility !== 'hidden' && st.opacity !== '0';
      });
    }
    document.addEventListener('touchstart', function (e) {
      depart = null;
      if (e.touches.length !== 1 || !estFiche(location.hash) || feuilleOuverte) return;
      var t = e.target;
      if (!t || !t.closest || t.closest('#kb-systeme, input, textarea, select, [contenteditable], [data-kb-sans-balayage]')) return;
      if (defilantEnLargeur(t) || dialogueOuvert()) return;
      depart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), hash: location.hash };
    }, { passive: true });
    // Dès que le geste part à l'horizontale, il est à nous : ni défilement, ni « page
    // précédente » du navigateur (Chrome le fait même avec overscroll-behavior).
    document.addEventListener('touchmove', function (e) {
      if (!depart || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - depart.x, dy = e.touches[0].clientY - depart.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2 && e.cancelable) e.preventDefault();
    }, { passive: false });
    document.addEventListener('touchcancel', function () { depart = null; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      var d = depart; depart = null;
      if (!d || d.hash !== location.hash || Date.now() - d.t > 900) return;
      var p = e.changedTouches[0], dx = p.clientX - d.x, dy = p.clientY - d.y;
      // Seul un geste franchement horizontal change de carte : le reste fait défiler la fiche.
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      if (lecteurModule && lecteurModule.actif()) return;
      var b = document.querySelector('[data-kb-carte="' + (dx < 0 ? 'suivante' : 'precedente') + '"]');
      if (b) b.click();
    }, { passive: true });
  })();

  /**
   * L'historique tel que le navigateur le tient (Navigation API : Chrome, le WebView
   * d'Android) : de la fiche, on remonte les entrées jusqu'à la première qui n'est pas
   * une fiche. Juste même au-delà des 50 entrées que Chrome garde. null s'il ne le dit pas.
   */
  function origineParNavigation() {
    var N = window.navigation;
    if (!N || !N.currentEntry || typeof N.entries !== 'function') return null;
    var entrees = N.entries(), i = N.currentEntry.index;
    if (!(i >= 0) || !entrees[i]) return null;
    for (var j = i; j >= 0; j--) {
      var u;
      try { u = new URL(entrees[j].url); } catch (e) { return null; }
      if (u.pathname !== location.pathname) return null;
      if (!estFiche(u.hash)) return j < i && NOMS_ECRANS[ecranDe(u.hash)] ? { hash: u.hash, pas: i - j } : null;
    }
    return null;
  }

  /** D'où vient la fiche affichée : { hash, nom, libelle, vers, pas }, « Mes cartes » à défaut. */
  function retourFiche() {
    var nav = estFiche(location.hash) ? origineParNavigation() : null;
    if (nav) {
      var n = ecranDe(nav.hash);
      return { hash: nav.hash, nom: n, libelle: NOMS_ECRANS[n][0], vers: NOMS_ECRANS[n][1], pas: nav.pas };
    }
    var id = parcours.ici, x = parcours.e[id], pas = 0;
    while (x && estFiche(x[0]) && pas < 100) { id = x[1]; x = parcours.e[id]; pas++; }
    var connu = x && pas > 0 && x[2] === location.pathname && NOMS_ECRANS[ecranDe(x[0])];
    var hash = connu ? x[0] : '#/cartes', nom = connu ? ecranDe(hash) : 'cartes';
    return { hash: hash, nom: nom, libelle: NOMS_ECRANS[nom][0], vers: NOMS_ECRANS[nom][1], pas: connu ? pas : 0 };
  }
  function revenir() {
    var r = retourFiche();
    if (!r.pas) { location.replace(r.hash); return; }
    // Si l'historique ne mène pas là (entrée effacée par le système), on y va sans empiler.
    function verifier() {
      window.removeEventListener('hashchange', verifier);
      clearTimeout(garde);
      if (ecranDe(location.hash) !== r.nom) location.replace(r.hash);
    }
    var garde = setTimeout(verifier, 1200);
    window.addEventListener('hashchange', verifier);
    history.go(-r.pas);
  }

  /* Bouton retour d'Android : d'abord la feuille ouverte, puis l'historique, puis quitter. */
  function brancherRetour() {
    var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!App || !App.addListener) return;
    App.addListener('backButton', function () {
      if (lecteur.fermer()) return;
      if (fermerFeuille()) return;
      if (carnet.retour()) return;
      if (mur.retour()) return;
      if (livre.retour()) return;
      var accueil = !location.hash || location.hash === '#/accueil' || location.hash === '#/';
      if (accueil) { App.exitApp(); return; }
      // canGoBack du WebView ignore les changements d'ancre : on tente le
      // retour, et faute d'historique on remonte à l'accueil.
      var avant = location.href;
      history.back();
      setTimeout(function () { if (location.href === avant) location.hash = '#/accueil'; }, 350);
    });
  }
  if (natif) brancherRetour();

  window.KB = {
    version: VERSION,
    natif: natif,
    themes: THEMES,
    racine: RACINE,
    themeCourant: themeCourant,
    themeInfo: themeInfo,
    urlTheme: urlTheme,
    serveur: serveur,
    normaliserServeur: normaliserServeur,
    definirServeur: function (url) { ecrire(CLE.serveur, url); },
    requete: requete,
    urlImage: urlImage,
    /** Charge `kb/<nom>.js` une fois. */
    partie: chargerPartie,
    /** À qui sont les données gardées sur ce téléphone ; null tant que le compte n'est pas connu. */
    compte: function () { return utilisateur ? serveur() + '|' + utilisateur._id : null; },
    connecter: connecter,
    inscrire: inscrire,
    moi: moi,
    deconnecter: deconnecter,
    oublierSession: oublierSession,
    mettreAJourCompte: mettreAJourCompte,
    changerTheme: changerTheme,
    demarrerTheme: demarrerTheme,
    ouvrirSerie: ouvrirSerie,
    ouvrirClasseur: ouvrirClasseur,
    allerSerie: allerSerie,
    aRattraper: function () { perime = true; },
    rattraper: rattraper,
    couverture: couvertureParCle,
    /** D'où vient la fiche affichée : { hash, nom, libelle, vers }. Le lien porte data-kb="retour". */
    retourFiche: retourFiche,
    /** Ouvre l'éditeur de couverture du classeur n d'une série suivie. */
    habiller: habiller,
    /** Le classeur affiché comme le vrai : pochettes, feuilles, couleur, tirages (data-kb="reglages-classeur"). */
    reglagesClasseur: reglagesClasseur,
    apercuCouverture: apercuCouverture,
    teintes: teintes,
    /** L'étoile (classeur de l'accueil) et le cœur (favori) d'un classeur. */
    boutonsClasseur: function (s, n) { return [boutonAccueil(s, n), boutonFavori(s, n)]; },
    /** Le classeur affiché à l'accueil, et l'étoile du classeur d'accueil (data-kb="choisir-classeur"). */
    choisirClasseur: choisirClasseur,
    /** Le grand classeur, plein écran : une ou deux pages selon la pose du téléphone (data-kb="livre"). */
    livre: livre,
    barres: barres,
    tourner: tournerSysteme,
    /** Le thème se redessine à cette page (KB.objectifs.quandChange). */
    redessinerTheme: function (raison, page) {
      if (surObjectif.length) surObjectif.forEach(function (fn) { fn({ raison: raison, page: page }); });
      else location.reload();
    },
    feuilleOuverte: function () { return !!feuilleOuverte; },
    /** Échanger, donner, vendre ou déclarer perdue une carte (data-kb="ceder:<index>"). */
    ceder: function (ref) { ceder(ref); },
    historique: historique,
    /** Diamants et boutique : l'état du compte tel que le serveur l'a dit, ou null. */
    boutique: boutique,
    economie: function () { return economie; },
    retenirEconomie: function (e) { economie = e; },
    nouvelleOperation: nouvelleOperation,
    /** « Mes classeurs » : filtres, recherche, tri, favoris ; et le rayon qui défile. */
    bibliotheque: bibliotheque,
    rayon: rayon,
    /** Set principal, master set, master ultra set : où on en est, quelles cartes, ce qui manque. */
    objectifs: objectifs,
    /** « 2 classeurs sur 3 · encore 1 libre », ou '' face à un serveur qui ne le dit pas. */
    texteClasseurs: function () { return texteClasseurs(window.KIBOTOS); },
    /**
     * Le booster de la série affichée (KIBOTOS.lot) appliqué au lot d'un thème :
     * `lignes` est son lot, `cle` le nom de la quantité dans une ligne.
     * Sans répétitions comptées, la charge est le nombre de cartes différentes.
     */
    booster: {
      max: function () { var K = window.KIBOTOS; return K && K.lot ? K.lot.max : BOOSTER_MAX; },
      repetitions: function () { var K = window.KIBOTOS; return !!(K && K.lot && K.lot.compteRepetitions); },
      charge: function (lignes, cle) {
        if (!KB.booster.repetitions()) return lignes.length;
        return lignes.reduce(function (t, l) { return t + (Number(l[cle]) || 0); }, 0);
      },
      plein: function (lignes, cle) { return KB.booster.charge(lignes, cle) >= KB.booster.max(); },
      /** Une carte de plus (nouvelle ligne, ou exemplaire de plus d'une ligne) tient-elle ? */
      accepte: function (lignes, cle, nouvelle) {
        if (!nouvelle && !KB.booster.repetitions()) return true;
        return !KB.booster.plein(lignes, cle);
      },
      unite: function (n) {
        var r = KB.booster.repetitions();
        return n > 1 ? (r ? 'exemplaires' : 'cartes différentes') : (r ? 'exemplaire' : 'carte différente');
      },
      refus: function () {
        sons.jouer('refus');
        return 'Booster plein : ' + KB.booster.max() + ' ' + KB.booster.unite(KB.booster.max()) + ' au plus. Validez d’abord.';
      }
    },
    /** Ce qu'un lecteur d'écran dit d'un classeur de l'étagère (KIBOTOS.mesSeries, KIBOTOS.mesClasseurs). */
    libelleClasseur: function (c) {
      var pct = c.total ? Math.floor(c.owned / c.total * 100) : 0;
      return c.titre + (c.serieNom && c.titre !== c.serieNom ? ', série ' + c.serieNom : '') + ', ' + c.code + ', ' + (c.objectif ? c.objectif.nom + ', ' : '') + c.owned + ' sur ' + c.total + ', ' + pct + ' %' +
        (c.niveau ? (c.runs > 1 ? ', classeur ' + c.niveau + ' sur ' + c.runs : '') : (c.runs > 1 ? ', faite ' + c.runs + ' fois' : '')) +
        (c.favori ? ', favori' : '') + (c.demo ? ', série d’exemple' : '') + ' : ouvrir le classeur';
    },
    /** Cartes détenues par nombre d'exemplaires, groupées au-delà de 8 : [{ min, max, n, court, long }]. */
    repartition: repartition,
    /**
     * Le son (et la vibration) d'un moment, s'il est activé dans les Réglages :
     * 'page' (page du classeur tournée), 'ajout' (carte mise dans le lot), 'lot', 'prise' (le déclic du lecteur), 'refus'.
     * Le noyau joue lui-même 'ecran', 'lot', 'refus' et le +1 d'une fiche.
     */
    effet: function (moment) { sons.jouer(moment); },
    /** Vibrer sans son (un motif de navigator.vibrate) ; rien si les vibrations sont coupées. */
    vibrer: function (motif) { sons.secouer(motif); },
    /** L'adresse de `www/`, d'où que la page ait été ouverte. */
    racine: RACINE,
    reglages: reglages,
    indisponible: indisponible,
    toast: toast,
    eur: eur,
    esc: esc,
    nb: function (n) { return fmtNb.format(n); },
    ajouterLot: KB_ACTIONS.ajouterLot,
    ajouterExemplaire: KB_ACTIONS.ajouterExemplaire,
    favori: KB_ACTIONS.favori,
    aller: function (v) { aller(v); },
    lecteur: lecteur,
    carnet: carnet,
    mur: mur,
    /** Où est rangé le classeur n d'une série (« Salon, étagère 2 »), ou une chaîne vide. */
    lieuClasseur: function (id, n) { var s = window.KIBOTOS.series.find(function (x) { return x.id === id; }); return (s && binderAuNiveau(s, n).place) || ''; },
    classeursRegles: classeursRegles,
    lot: { puce: lotTirages.puce, ligne: lotTirages.ligne, dernier: lotTirages.dernier },
    peutFavori: KB_ACTIONS.peutFavori,
    fermerFeuille: fermerFeuille,
    ouvrirFeuille: ouvrirFeuille,
    blocThemes: blocThemes,
    couche: couche,
    el: el
  };

  var themeDeLaPage = script && script.dataset.theme;
  if (themeDeLaPage) {
    if (document.body) demarrerTheme(themeDeLaPage);
    else document.addEventListener('DOMContentLoaded', function () { demarrerTheme(themeDeLaPage); });
  }
})();
