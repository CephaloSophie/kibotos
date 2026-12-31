/* Kibôtos mobile — tout ce qu'on possède et tout ce qu'on cherche, gardé sur le téléphone.
   Dans un salon le réseau manque : le carnet d'échange et le scan « Vérifier » lisent d'ici, et le
   serveur ne renvoie que les séries qui ont changé (`stamp`, server/src/modules/tradebook/).
   Un seul compte à la fois ; tout s'efface à la déconnexion (KB.deconnecter). */
(function () {
  'use strict';
  var KB = window.KB;
  var BASE = 'kibotos-carnet', MARQUE = 'kb.carnet', PAR_LOT = 40, FRAIS_MS = 15000;
  var COLONNES = ['index', 'number', 'name', 'image', 'priceEur', 'pocket', 'quantity', 'held', 'wanted', 'printings', 'spare', 'spares'];

  /* ───── Une carte : la liste reçue du serveur, lue par ses colonnes. Cinq cents classeurs font cent mille cartes. ───── */
  function Carte(serie, rangee) { this.serie = serie; this.r = rangee; }
  [['index', 0], ['number', ''], ['name', ''], ['_image', ''], ['price', 0], ['pocket', 0], ['qty', 0], ['held', null], ['wanted', 0], ['printings', null], ['spare', 0], ['spares', null]].forEach(function (x, i) {
    Object.defineProperty(Carte.prototype, x[0], { get: function () { return this.r[i] || x[1]; } });
  });
  Object.defineProperty(Carte.prototype, 'id', { get: function () { return this.serie.id + ':' + this.r[0]; } });
  Object.defineProperty(Carte.prototype, 'image', { get: function () { return KB.urlImage(this._image); } });

  /** Où elle est rangée : { page, pochette, tome }, ou null si l'objectif ne la demande pas. */
  function lieu(c) {
    var s = c.serie;
    if (!c.pocket || !s.pockets) return null;
    var page = Math.floor((c.pocket - 1) / s.pockets) + 1, t = window.KBRegles.volumeOf(page, s.volumePages || page);
    return { page: t.page, absolue: page, pochette: (c.pocket - 1) % s.pockets + 1, tome: s.volumes > 1 ? t.volume : null };
  }
  /** « Tome 2 · page 4, pochette 2 · Salon ». */
  function texteLieu(c) {
    var l = lieu(c);
    if (!l) return c.serie.place || '';
    return (l.tome ? 'Tome ' + l.tome + ' · ' : '') + 'page ' + l.page + ', pochette ' + l.pochette + (c.serie.place ? ' · ' + c.serie.place : '');
  }

  /* ───── La base du téléphone (IndexedDB) ; sans elle, tout marche en ligne ───── */
  function promettre(requete) {
    return new Promise(function (ok, ko) { requete.onsuccess = function () { ok(requete.result); }; requete.onerror = function () { ko(requete.error); }; });
  }
  var ouverture = null;
  function ouvrirBase() {
    if (!ouverture) {
      ouverture = new Promise(function (ok) {
        var r;
        try { r = indexedDB.open(BASE, 1); } catch (e) { ok(null); return; }
        r.onupgradeneeded = function () { r.result.createObjectStore('meta'); r.result.createObjectStore('series'); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = r.onblocked = function () { ok(null); };
      });
    }
    return ouverture;
  }
  function lireGarde() {
    var vide = { compte: null, date: null, sommaire: null, cartes: new Map() };
    return ouvrirBase().then(function (db) {
      if (!db) return vide;
      var tx = db.transaction(['meta', 'series']), meta = tx.objectStore('meta'), series = tx.objectStore('series');
      return Promise.all([promettre(meta.get('compte')), promettre(meta.get('date')), promettre(meta.get('sommaire')), promettre(series.getAllKeys()), promettre(series.getAll())]).then(function (r) {
        return { compte: r[0] || null, date: r[1] || null, sommaire: r[2] || null, cartes: new Map(r[3].map(function (id, i) { return [id, r[4][i]]; })) };
      });
    }).catch(function () { return vide; });
  }
  /** Écrit ce qui a changé ; `tout` vide d'abord la base (elle était à un autre compte). */
  function garder(g, recues, parties, tout) {
    return ouvrirBase().then(function (db) {
      if (!db) return;
      var tx = db.transaction(['meta', 'series'], 'readwrite'), meta = tx.objectStore('meta'), series = tx.objectStore('series');
      if (tout) series.clear();
      parties.forEach(function (id) { series.delete(id); });
      recues.forEach(function (id) { series.put(g.cartes.get(id), id); });
      meta.put(g.compte, 'compte'); meta.put(g.date, 'date'); meta.put(g.sommaire, 'sommaire');
      return new Promise(function (ok) {
        tx.oncomplete = function () { try { localStorage.setItem(MARQUE, '1'); } catch (e) { /* mode privé */ } ok(); };
        tx.onerror = tx.onabort = ok;
      });
    }).catch(function () { /* plus de place : le carnet reste en mémoire */ });
  }

  /* ───── Le carnet composé ───── */
  var memoire = null;   // ce que la base contient, gardé d'une ouverture à l'autre
  function composer(g, etat) {
    var series = (g.sommaire || []).map(function (s) {
      var d = g.cartes.get(s.id) || {};
      var serie = Object.assign({}, s, { titre: s.alias || s.name, pockets: d.pockets || 0, volumePages: d.volumePages || 0, volumes: d.volumes || 1 });
      serie.cartes = (d.cards || []).map(function (r) { return new Carte(serie, r); });
      return serie;
    });
    var toutes = null;
    return {
      series: series, date: g.date, horsLigne: !!etat.horsLigne, complet: !!etat.complet,
      cartes: function () { return toutes || (toutes = [].concat.apply([], series.map(function (s) { return s.cartes; }))); },
      carte: function (serieId, index) {
        var s = series.find(function (x) { return x.id === String(serieId); });
        return (s && s.cartes.find(function (c) { return c.index === Number(index); })) || null;
      }
    };
  }

  function ranger(donnees, columns) {
    var places = COLONNES.map(function (nom) { return columns.indexOf(nom); });
    var pareil = places.every(function (p, i) { return p === i; });
    return donnees.map(function (d) {
      return {
        id: String(d.id), stamp: d.stamp, pockets: d.pockets, volumePages: d.volumePages, volumes: d.volumes,
        cards: pareil ? d.cards : d.cards.map(function (r) { return places.map(function (p) { return r[p] || 0; }); })
      };
    });
  }

  /** Ce que le serveur a de neuf. `avance(part)` : de 0 à 1, pour la première fois, la seule qui soit longue. */
  function synchroniser(g, avance) {
    return KB.requete('/tradebook', { toutes: true }).then(function (r) {
      var compte = KB.compte(), autre = g.compte !== compte;
      if (autre) { g.cartes = new Map(); g.compte = compte; }
      g.sommaire = r.data.map(function (s) { return Object.assign(s, { id: String(s.id) }); });
      var ids = new Set(g.sommaire.map(function (s) { return s.id; }));
      var parties = Array.from(g.cartes.keys()).filter(function (id) { return !ids.has(id); });
      parties.forEach(function (id) { g.cartes.delete(id); });
      var a = g.sommaire.filter(function (s) { var d = g.cartes.get(s.id); return !d || d.stamp !== s.stamp; }).map(function (s) { return s.id; });
      var recues = [], total = a.length;
      function suite() {
        if (!a.length) return Promise.resolve();
        return KB.requete('/tradebook/cards?series=' + a.splice(0, PAR_LOT).join(','), { toutes: true }).then(function (x) {
          ranger(x.data, x.columns).forEach(function (d) { g.cartes.set(d.id, d); recues.push(d.id); });
          if (avance) avance((total - a.length) / total);
          return suite();
        });
      }
      return suite().then(function () {
        g.date = Date.now();
        garder(g, recues, parties, autre);
        return g;
      });
    });
  }

  /**
   * Le carnet : d'abord ce que le téléphone garde (`provisoire`, s'il y a de quoi), puis, en réponse, ce
   * que le serveur en dit. Sans réseau, la réponse est ce que le téléphone garde, `horsLigne` ; sans
   * rien de gardé non plus, l'erreur.
   */
  var enCours = null;
  function charger(options) {
    options = options || {};
    if (memoire && !options.neuf && Date.now() - memoire.lu < FRAIS_MS) return Promise.resolve(memoire.monde);
    var lue = memoire ? Promise.resolve(memoire.g) : lireGarde();
    return lue.then(function (g) {
      // Le compte n'est pas connu hors ligne : ce qui est gardé est à celui qui s'est connecté ici.
      var aMoi = g.sommaire && (!KB.compte() || g.compte === KB.compte());
      if (aMoi && options.provisoire) options.provisoire(memoire ? memoire.monde : composer(g, {}));
      if (!enCours) {
        enCours = synchroniser(g, function (part) { if (options.avance) options.avance(part); }).then(function () {
          memoire = { g: g, lu: Date.now(), monde: composer(g, { complet: true }) };
          return memoire.monde;
        });
        enCours.catch(function () {}).then(function () { enCours = null; });
      }
      return enCours.catch(function (e) {
        if (!aMoi || e.statut === 401) throw e;
        return composer(g, { horsLigne: true });
      });
    });
  }

  /** À la déconnexion : rien de la collection ne reste sur ce téléphone. */
  function oublier() {
    memoire = null;
    try { localStorage.removeItem(MARQUE); } catch (e) { /* mode privé */ }
    return (ouverture || Promise.resolve(null)).then(function (db) {
      if (db) db.close();
      ouverture = null;
      return new Promise(function (ok) {
        setTimeout(ok, 1500);
        try { var r = indexedDB.deleteDatabase(BASE); r.onsuccess = r.onerror = r.onblocked = ok; } catch (e) { ok(); }
      });
    });
  }

  window.KBMonde = { charger: charger, oublier: oublier, lieu: lieu, texteLieu: texteLieu, perime: function () { if (memoire) memoire.lu = 0; } };
})();
