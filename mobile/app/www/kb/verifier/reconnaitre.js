/* Kibôtos mobile — quelle carte est-ce, parmi toutes mes séries ?
   Le lecteur (kb/lecteur.js) sait reconnaître une carte dans une série. Ici, on trouve d'abord les
   quelques séries dont elle peut venir — le code imprimé, le numéro sur son total, le nom —, puis on
   le lui demande pour chacune. Une carte qui n'est dans aucune se demande au serveur : ne pas la
   connaître n'est pas ne pas l'avoir, et l'écran ne dit jamais l'un pour l'autre. */
(function () {
  'use strict';
  var KB = window.KB;
  var SERIES_MAX = 12, CHOIX_MAX = 8;
  var FORCE = { 'numero+nom': 5, numero: 4, 'nom+proche': 3, 'numero-une-fois': 2, nom: 1 };
  // En haut d'une carte, ce qui n'est pas son nom.
  var PAS_UN_NOM = /^(NIVEAU|STAGE|BASE|BASIC|DEBASE|EVOLUTION|EVOLVES|DRESSEUR|TRAINER|SUPPORTER|OBJET|ITEM|STADE|STADIUM|ENERGIE|ENERGY|OUTIL|TOOL|PV|HP|EX$|VMAX$|VSTAR$|\d+$)/;

  window.KBReconnaitre = function (monde) {
    var O = window.KBLecteur.outils;
    var parNumero = new Map(), parNom = new Map(), parCode = new Map(), parCle = new Map(), savoirs = new Map();
    function mettre(m, cle, x) { var l = m.get(cle); if (l) l.push(x); else m.set(cle, [x]); }
    function compact(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }

    monde.series.forEach(function (s) {
      if (s.code) mettre(parCode, compact(s.code), s);
      s.cartes.forEach(function (c) {
        var n = compact(c.number), m = n.match(/^(\d+)\/(\d+)$/), nom = O.normal(c.name);
        if (m) mettre(parNumero, Number(m[1]) + '/' + Number(m[2]), c);
        else if (n.length >= 4) mettre(parCle, n, c);
        if (nom.length >= 3) mettre(parNom, nom, c);
      });
    });

    /** Ce que le lecteur sait d'une série (la forme de `connaissance()`), calculé au premier besoin. */
    function savoirDe(s) {
      if (savoirs.has(s.id)) return savoirs.get(s.id);
      var numeros = new Map(), generiques = [], totaux = new Set();
      s.cartes.forEach(function (c) {
        var n = compact(c.number), m = n.match(/^(\d+)\/(\d+)$/);
        if (m) { numeros.set(Number(m[1]) + '/' + Number(m[2]), c); totaux.add(Number(m[2])); } else if (n.length >= 4) generiques.push({ cle: n, carte: c });
      });
      var savoir = {
        serie: { id: s.id, code: s.code, language: s.language }, code: compact(s.code), langue: compact(s.language), parNumero: numeros, generiques: generiques,
        totaux: totaux, codes: [], cartes: s.cartes, parId: new Map(s.cartes.map(function (c) { return [c.id, c]; }))
      };
      savoirs.set(s.id, savoir);
      return savoir;
    }

    /* ───── De quelles séries peut-elle venir ? ───── */
    function codesLus(texte) {
      var trouves = new Set();
      texte.split(/[^A-Z0-9]+/).forEach(function (mot) {
        // « DLR », ou « DLRFR » quand la langue y est collée.
        [mot, O.langues.indexOf(mot.slice(-2)) >= 0 ? mot.slice(0, -2) : ''].forEach(function (m) { if (m.length >= 2 && parCode.has(m)) parCode.get(m).forEach(function (s) { trouves.add(s); }); });
      });
      return trouves;
    }
    function numerosLus(texte) {
      var out = [], re = /([0-9A-Z]{1,4})\s*\/\s*([0-9A-Z]{2,4})/g, m;
      while ((m = re.exec(texte))) {
        var n = O.chiffres(m[1].slice(-3)), t = O.chiffres(m[2].slice(0, 3));
        if (/^\d+$/.test(n) && /^\d+$/.test(t)) out.push({ cle: Number(n) + '/' + Number(t), imprime: /^\d+$/.test(m[1]) && /^\d+$/.test(m[2]) ? m[1] + '/' + m[2] : null, avant: texte.slice(Math.max(0, texte.lastIndexOf('\n', m.index) + 1, m.index - 14), m.index) });
      }
      return out;
    }
    function candidates(textes) {
      var points = new Map(), codes = new Set();
      function donner(s, n) { points.set(s, (points.get(s) || 0) + n); }
      textes.forEach(function (brut) {
        var t = String(brut || '').toUpperCase();
        numerosLus(t).forEach(function (n) {
          (parNumero.get(n.cle) || []).forEach(function (c) { donner(c.serie, 2); });
          // Le code ne compte que devant le numéro : « MEW » est aussi un nom.
          codesLus(n.avant).forEach(function (s) { codes.add(s); donner(s, 3); });
        });
        (t.match(/[A-Z0-9]{2,6}-[A-Z]{0,3}\d{2,4}/g) || []).forEach(function (cle) { (parCle.get(cle) || []).forEach(function (c) { donner(c.serie, 4); }); });
        new Set((parNom.get(O.normal(t).replace(/(PV|HP)?\d+$/, '')) || []).map(function (c) { return c.serie; })).forEach(function (s) { donner(s, 3); });
      });
      var liste = Array.from(points.keys()).sort(function (a, b) { return points.get(b) - points.get(a); });
      // Le code imprimé tranche entre deux séries de même total.
      return (codes.size ? liste.filter(function (s) { return codes.has(s); }) : liste).slice(0, SERIES_MAX);
    }

    /* ───── Le nom écrit en haut de la carte ───── */
    function titres(lectures) {
      var out = [];
      lectures.forEach(function (d) {
        (d.lignes || []).forEach(function (l) {
          var b = l.b, t = O.normal(l.t).replace(/(PV|HP)?\d+$/, '');
          if ((b && (b[1] > 250 || b[3] < 18)) || t.length < 4 || PAS_UN_NOM.test(t)) return;
          var texte = String(l.t).replace(/\s*(PV|HP)?\s*\d+\s*$/i, '').trim();
          if (out.indexOf(texte) < 0) out.push(texte);
        });
      });
      return out;
    }

    /**
     * Les images d'une rafale → { carte, sure, doute }, { plusieurs: [cartes] }, { autre } ou null.
     * `sure` : le numéro et le nom disent la même carte, d'une seule série : inutile de lire la suite.
     * `doute` : le numéro seul a parlé, quand un nom qu'on ne connaît pas se lit en haut.
     */
    function identifier(lectures, final) {
      var textes = [];
      lectures.forEach(function (d) { (d.lignes || []).forEach(function (l) { textes.push(l.t); }); });
      var force = 0, trouvees = [], autre = null;
      candidates(textes).forEach(function (s) {
        // Chaque série lit la même image avec son savoir à elle : le lecteur y garde ce qu'il a lu.
        var vues = lectures.map(function (d) {
          d.parSerie = d.parSerie || {};
          return d.parSerie[s.id] || (d.parSerie[s.id] = { lignes: d.lignes });
        });
        var id = O.identifier(vues, savoirDe(s), final);
        if (!id) return;
        if (id.autre) { autre = autre || id.autre; return; }
        var f = FORCE[id.mode] || 1;
        if (f > force) { force = f; trouvees = [id.carte]; } else if (f === force) trouvees.push(id.carte);
      });
      if (!trouvees.length) return autre && final ? { autre: autre } : null;
      if (!final && force < FORCE['numero+nom']) return null;
      if (trouvees.length > 1) return final ? { plusieurs: trouvees.slice(0, CHOIX_MAX) } : null;
      var sansNom = force === FORCE.numero || force === FORCE['numero-une-fois'];
      return { carte: trouvees[0], sure: force === FORCE['numero+nom'], doute: sansNom && titres(lectures).length > 0 };
    }

    /** La bande de la référence, dans un navigateur : les cartes qu'elle désigne, et l'identifiant imprimé s'il s'y lit. */
    function lire(texte) {
      var t = String(texte || '').toUpperCase(), cartes = [], sures = [];
      candidates([t]).forEach(function (s) {
        var lu = O.analyser(t, savoirDe(s));
        lu.exactes.forEach(function (c) { if (cartes.indexOf(c) < 0) { cartes.push(c); if (lu.sur) sures.push(c); } });
      });
      return { cartes: sures.length ? sures : cartes, identifiant: cartes.length ? null : identifiant([t]), brut: numerosLus(t).length > 0 };
    }
    function identifiant(textes) {
      for (var i = 0; i < textes.length; i++) {
        var lus = numerosLus(String(textes[i] || '').toUpperCase());
        for (var k = 0; k < lus.length; k++) {
          var m = lus[k].imprime && lus[k].avant.match(/([A-Z0-9]{2,6})[^A-Z0-9]*(FR|EN|DE|IT|ES|PT|JA|JP|KO|ZH)[^A-Z0-9]*$/);
          if (m) return m[1] + '-' + m[2].toLowerCase() + '-' + lus[k].imprime;
        }
      }
      return null;
    }

    /**
     * Une carte d'aucune de mes séries : le serveur la cherche dans tout le catalogue. Rend sa réponse
     * (kb `/cards/identify`), ou null si elle n'y est pas, si rien d'utile n'a été lu, ou sans réseau.
     */
    function demander(lectures, connu) {
      var textes = [];
      lectures.forEach(function (d) { (d.lignes || []).forEach(function (l) { textes.push(l.t); }); });
      var id = connu || identifiant(textes), noms = titres(lectures), numeros = [];
      textes.forEach(function (t) { numerosLus(String(t).toUpperCase()).forEach(function (n) { if (n.imprime && numeros.indexOf(n.imprime) < 0) numeros.push(n.imprime); }); });
      var essais = (id ? ['id=' + encodeURIComponent(id)] : []).concat(noms.length ? numeros.slice(0, 2).map(function (n) {
        return 'number=' + encodeURIComponent(n) + '&names=' + encodeURIComponent(noms.slice(0, 8).join('\n'));
      }) : []);
      function suivant() {
        if (!essais.length) return Promise.resolve(null);
        return KB.requete('/cards/identify?' + essais.shift(), { toutes: true }).then(null, function (e) { return e.statut ? suivant() : null; });
      }
      return suivant();
    }

    return { identifier: identifier, lire: lire, demander: demander };
  };
})();
