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

  var VERSION = '2.0.4';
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

  /* Couvertures de classeur : la même liste que client/src/binderThemes.js. */
  var BINDER_THEMES = [
    { key: 'classique', label: 'Classique', from: '#4a3a22', to: '#1c160d', ink: '#fbf3e2', accent: '#f5b83d' },
    { key: 'ecarlate', label: 'Écarlate', from: '#c22a33', to: '#6a0f18', ink: '#ffffff', accent: '#ffd36b' },
    { key: 'ocean', label: 'Océan', from: '#1a63b8', to: '#0b2b5c', ink: '#ffffff', accent: '#8fdcff' },
    { key: 'foret', label: 'Forêt', from: '#24724a', to: '#0e3520', ink: '#ffffff', accent: '#b9ef8c' },
    { key: 'soleil', label: 'Soleil', from: '#f6c431', to: '#d98b0b', ink: '#2a1800', accent: '#5a3300' },
    { key: 'amethyste', label: 'Améthyste', from: '#7a3fbe', to: '#33135c', ink: '#ffffff', accent: '#f0c8ff' },
    { key: 'corail', label: 'Corail', from: '#c24129', to: '#8a2026', ink: '#ffffff', accent: '#ffe7b8' },
    { key: 'glace', label: 'Glace', from: '#cdeef7', to: '#82bfd8', ink: '#082c3b', accent: '#0b4a66' },
    { key: 'nuit', label: 'Nuit', from: '#252c50', to: '#090b18', ink: '#eef1ff', accent: '#a9b8ff' },
    { key: 'rose', label: 'Rose', from: '#c43a74', to: '#7c1248', ink: '#ffffff', accent: '#ffe0ee' },
    { key: 'ardoise', label: 'Ardoise', from: '#5a6372', to: '#262b33', ink: '#ffffff', accent: '#dfe6ef' },
    { key: 'cuivre', label: 'Cuivre', from: '#ad6230', to: '#57290f', ink: '#ffffff', accent: '#ffd8a6' }
  ];
  function autoThemeKey(series) {
    var seed = String(series._id || series.setNumber || series.name || '');
    var h = 0;
    for (var i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return BINDER_THEMES[h % BINDER_THEMES.length].key;
  }

  /* ───────── Environnement et mémoire locale ───────── */
  var CLE = { serveur: 'kb.serveur', jeton: 'kb.jeton', theme: 'kb.theme', serie: 'kb.serie.' };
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
    if (categorieActive) entetes['X-Kibotos-Category'] = categorieActive;
    return fetch(base + '/api/v1' + chemin, {
      method: options.methode || 'GET',
      headers: entetes,
      body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined,
      credentials: natif ? 'omit' : 'same-origin',
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw erreur(data.error || ('Erreur ' + res.status), res.status);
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
    return requete('/auth/logout', { methode: 'POST' }).catch(function () { /* déjà fermée */ }).then(function () {
      ecrire(CLE.jeton, null);
      location.replace(RACINE + 'index.html');
    });
  }
  function mettreAJourCompte(champs) {
    return requete('/auth/me', { methode: 'PATCH', corps: champs }).then(function (r) {
      utilisateur = r.user;
      categorieActive = r.user.activeCategoryId || null;
      return r.user;
    });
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
      runs: s.runs || 1,
      total: s.totalCards || 0,
      owned: st.ownedDistinct || 0,
      ownedQty: st.ownedQty || 0,
      valueEur: st.valueEur || 0,
      // Les sept maquettes sont dessinées pour des pochettes 3 × 3, à la taille d'un téléphone.
      binder: { rows: 3, cols: 3 },
      levels: st.levels || [],
      demo: false
    };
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
      requete('/favorites')
    ]).then(function (r) {
      var suivies = r[0].data.map(versSerie);
      var favoris = r[1].data.map(function (f) {
        return { id: String(f._id), name: f.name, color: f.color || '#888888', count: f.cards || 0 };
      });
      if (!suivies.length) return { vide: true, favoris: favoris };

      var choisie = lire(cleSerie());
      var courante = suivies.find(function (s) { return s.id === choisie; }) || suivies[0];
      return requete('/series/' + courante.id + '/deck').then(function (deck) {
        var cartes = deck.cards.map(function (c) {
          return {
            id: String(c.id), index: c.index, number: c.number, identifier: c.identifier || null, name: c.name,
            rarity: c.rarity || '—', illustrator: c.illustrator || '—',
            price: c.price || 0, image: urlImage(c.image), qty: c.qty,
            favorites: c.favorites, firstAt: c.firstAt, lastAt: c.lastAt
          };
        });
        var t = totaux(cartes);
        // L'exemple de saisie (« 51/103 » dans les maquettes) suit la série affichée.
        var ex = cartes.find(function (c) { return c.index === 51; }) || cartes[Math.floor(cartes.length / 2)] || { index: 1, name: '' };
        Object.assign(courante, {
          owned: t.ownedDistinct, ownedQty: t.ownedQty, valueEur: t.valueEur, total: cartes.length, levels: deck.series.levels || courante.levels,
          // Ce que la caméra lit en bas des cartes : code, langue, total imprimé.
          code: deck.series.code || courante.code, language: deck.series.language || null, printedTotal: deck.series.printedTotal || null
        });
        // La série affichée en tête : les maquettes lisent la première série réelle.
        var series = [courante].concat(suivies.filter(function (s) { return s !== courante; }));
        return {
          kibotos: {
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
            binderThemes: BINDER_THEMES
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

  /* Les thèmes confirment eux-mêmes une action, tout de suite : le noyau ne parle
     qu'en cas d'échec. L'écran a alors déjà changé : on recharge, pour qu'il
     redise ce que le serveur a vraiment. */
  function echec(err) {
    toast(err.message || 'Échec de l’enregistrement', 'erreur');
    if (err.statut === 401) { setTimeout(function () { location.replace(RACINE + 'index.html'); }, 1400); return; }
    setTimeout(function () { location.reload(); }, 2200);
    throw err;
  }

  var KB_ACTIONS = {
    /** Un lot : [{ index | card, qty }], 10 lignes au plus. */
    ajouterLot: function (lignes) {
      var lines = lignes.map(function (l) {
        var c = carte(l.card || l.index);
        return c ? { cardId: c.id, quantity: Math.max(1, l.qty || 1) } : null;
      }).filter(Boolean);
      if (!lines.length) return Promise.resolve(null);
      return requete('/collection/batches', { methode: 'POST', corps: { lines: lines } }).catch(echec);
    },
    /** +1 (ou −1) exemplaire d'une carte. */
    ajouterExemplaire: function (ref, delta) {
      var c = carte(ref);
      if (!c) return Promise.resolve(null);
      var d = delta === undefined ? 1 : delta;
      return requete('/collection/cards/' + c.id + '/increment', { methode: 'POST', corps: { delta: d } }).catch(echec);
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
    if (K && String(id) === K.currentSeriesId) { location.hash = hash || '#/classeur/1'; return; }
    ecrire(cleSerie(), String(id));
    location.replace(location.pathname + (hash || '#/classeur/1'));
    location.reload();
  }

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
  function voileErreur(message, reessayer) {
    if (!voile) montrerVoile(themeCourant() || THEME_PAR_DEFAUT);
    voile.querySelector('.voile__barre').remove();
    voile.querySelector('.voile__texte').textContent = message;
    var actions = el('<div class="voile__actions"></div>');
    var b1 = el('<button type="button" class="bouton bouton--plein">Réessayer</button>');
    b1.addEventListener('click', reessayer);
    var b2 = el('<button type="button" class="bouton">' + (natif ? 'Changer de serveur' : 'Se reconnecter') + '</button>');
    b2.addEventListener('click', function () { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); });
    actions.appendChild(b1); actions.appendChild(b2);
    voile.appendChild(actions);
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
    var pct = s.total ? Math.round(s.owned / s.total * 100) : 0;
    var l = el('<button type="button" class="serie' + (courante ? ' serie--courante' : '') + '" aria-current="' + (courante ? 'true' : 'false') + '">' +
      '<span class="serie__dos" style="background:linear-gradient(160deg,' + bt.from + ',' + bt.to + ');color:' + bt.ink + '">' + esc(s.code || '') + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(s.name) + '</span>' +
      '<span class="serie__meta">' + s.owned + ' / ' + s.total + ' · ' + pct + ' %' + (s.alias ? ' · « ' + esc(s.alias) + ' »' : '') + '</span></span>' +
      (courante ? '<span class="pastille">Affichée</span>' : '') + '</button>');
    l.addEventListener('click', function () { fermerFeuille(true); ouvrirSerie(s.id, '#/accueil'); });
    return l;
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
      var p = el('<button type="button" class="puce" role="radio" aria-checked="' + actif + '">' + esc(c.icon ? c.icon + ' ' : '') + esc(c.name) + '</button>');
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
          '<span class="serie__meta">' + c.series + ' série' + (c.series > 1 ? 's' : '') + '</span></span><button type="button" class="bouton bouton--petit bouton--plein">Ajouter</button></div>');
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

    var sThemes = el('<section class="section" id="kb-themes"><h3>Thème</h3><p class="discret">Sept façons de tenir la même collection. Le changement est immédiat ; vos cartes ne bougent pas.</p></section>');
    sThemes.appendChild(blocThemes(themeActif));
    corps.appendChild(sThemes);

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

    var sColl = el('<section class="section" id="kb-collections"><h3>Collection</h3><p class="discret">Chargement…</p></section>');
    corps.appendChild(sColl);
    requete('/categories').then(function (r) {
      sColl.querySelector('.discret').remove();
      sColl.appendChild(blocCollections(r.data));
    }, function (e) { sColl.querySelector('.discret').textContent = e.message; });

    var sCompte = el('<section class="section"><h3>Compte</h3>' +
      '<div class="compte"><span class="avatar" aria-hidden="true">' + esc((utilisateur.displayName || utilisateur.username).slice(0, 1).toUpperCase()) + '</span>' +
      '<span class="serie__texte"><span class="serie__nom">' + esc(utilisateur.displayName) + '</span><span class="serie__meta">@' + esc(utilisateur.username) + '</span></span></div>' +
      '<button type="button" class="bouton bouton--large">Se déconnecter</button></section>');
    sCompte.querySelector('button').addEventListener('click', deconnecter);
    corps.appendChild(sCompte);

    var sApropos = el('<section class="section"><h3>À propos</h3>' +
      '<p class="discret">Kibôtos mobile ' + VERSION + (natif ? ' · serveur ' + esc(serveur()) : '') + '</p>' +
      '<p class="discret kb-version-serveur" hidden></p>' +
      '<p class="discret">Inventaire, échanges, historique et sauvegardes sont dans la version complète, sur ordinateur.</p></section>');
    corps.appendChild(sApropos);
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
   * Une entrée du menu qui n'existe que dans la version complète. Pas de lien
   * vers elle : elle mène aussi à l'administration, absente du mobile.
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
      moi().then(function (u) {
        if (!(u.categoryIds || []).length) { location.replace(RACINE + 'index.html'); return null; }
        return chargerDonnees();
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
        s.onload = function () { cacherVoile(); };
        s.onerror = function () { voileErreur('Le thème n’a pas pu se charger.', function () { location.reload(); }); };
        document.body.appendChild(s);
      }).catch(function (err) {
        if (err.statut === 401) { ecrire(CLE.jeton, null); location.replace(RACINE + 'index.html'); return; }
        voileErreur(err.message, function () { location.reload(); });
      });
    }
    if (natif && (!serveur() || !lire(CLE.jeton))) { location.replace(RACINE + 'index.html'); return; }
    essayer();
  }

  /* Ce que les thèmes délèguent au noyau, par un attribut posé dans leur menu :
       data-kb="reglages" · "catalogue" · "serie:<id>" · "indispo:<nom>".
     Intercepté avant les gestionnaires du thème, qui n'ont rien à en savoir. */
  document.addEventListener('click', function (e) {
    var cible = e.target.closest && e.target.closest('[data-kb]');
    if (!cible) return;
    e.preventDefault();
    e.stopPropagation();
    aller(cible.getAttribute('data-kb'), cible);
  }, true);

  /** Les mêmes codes, appelés par un thème qui doit d'abord refermer son menu. */
  function aller(v, cible) {
    if (v === 'camera') lecteur.ouvrir(cible);
    else if (v === 'reglages') reglages();
    else if (v === 'catalogue') reglages('catalogue');
    else if (v.indexOf('serie:') === 0) ouvrirSerie(v.slice(6));
    else if (v.indexOf('indispo:') === 0) indisponible(v.slice(8));
  }

  /* — Lecteur de cartes par la caméra (mobile/LECTEUR.md) —
     Son code (kb/lecteur.js) et son moteur ne se chargent qu'au premier usage.
     Un thème branche son lot sur l'écran d'ajout :
       KB.lecteur.brancher({ ajouter(carte) → 'plein' si le lot est plein, retirer(carte), valider() })
     et pose data-kb-champ sur son champ de saisie, data-kb="camera" sur son bouton. */
  var lecteurRappels = null, lecteurModule = null, lecteurChargement = null;
  function chargerLecteur() {
    if (lecteurModule) return Promise.resolve(lecteurModule);
    if (!lecteurChargement) {
      lecteurChargement = new Promise(function (ok, ko) {
        var s = document.createElement('script');
        s.src = RACINE + 'kb/lecteur.js';
        s.onload = function () { lecteurModule = window.KBLecteur; ok(lecteurModule); };
        s.onerror = function () { lecteurChargement = null; ko(erreur('Le lecteur de cartes n’a pas pu se charger', 0)); };
        document.head.appendChild(s);
      });
    }
    return lecteurChargement;
  }
  var lecteur = {
    brancher: function (rappels) { lecteurRappels = rappels; },
    rappels: function () { return lecteurRappels; },
    ouvrir: function (depuis) {
      chargerLecteur().then(function (m) { m.ouvrir(depuis); }, function (e) { toast(e.message, 'erreur'); });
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

  /* Bouton retour d'Android : d'abord la feuille ouverte, puis l'historique, puis quitter. */
  function brancherRetour() {
    var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!App || !App.addListener) return;
    App.addListener('backButton', function () {
      if (lecteur.fermer()) return;
      if (fermerFeuille()) return;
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
    connecter: connecter,
    inscrire: inscrire,
    moi: moi,
    deconnecter: deconnecter,
    mettreAJourCompte: mettreAJourCompte,
    changerTheme: changerTheme,
    demarrerTheme: demarrerTheme,
    ouvrirSerie: ouvrirSerie,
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
