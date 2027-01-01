/** Mes séries et Mes classeurs : deux étagères tirées des mêmes séries. */
import { ecrire, lire } from './config.js';
import { BINDER_THEMES, DEFAULT_SHOW } from './couvertures.js';
import { utilisateur } from './compte.js';
import { avancement, couvertureDe, couvertureParCle, fondCouverture, niveauDe, titreDe } from './niveaux.js';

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
export function construireClasseurs(series, courante, niveauVu, deplies) {
  const liste = [], vus = classeursVus();
  series.forEach(function (s) {
    const runs = Math.max(1, s.runs || 1);
    const niveaux = deplies ? Array.from({ length: runs }, function (_, i) { return i + 1; }) : [1];
    niveaux.forEach(function (n) {
      const c = (s.covers || {})[n] || {};
      const t = couvertureParCle(couvertureDe(s, n)) || BINDER_THEMES[0];
      const titre = titreDe(s, n);
      const voir = {};
      (c.show || DEFAULT_SHOW).forEach(function (k) { voir[k] = true; });
      const estCourante = s.id === courante.id;
      const courant = estCourante && (deplies ? n === niveauVu : niveauVu === 1);
      const lv = deplies ? niveauDe(s, n) : null;
      const av = avancement(s, n);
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

/* La bibliothèque : « Mes classeurs » et « Mes séries ».
   Le noyau filtre, cherche, trie et retient ; chaque thème dessine ses livres. Les deux
   étagères se règlent ensemble ; `quoi` dit laquelle on montre : 'classeurs' (un livre par
   fois, par défaut) ou 'series' (un par série). */
function cleVus() { return 'kb.vus.' + (utilisateur ? utilisateur._id : ''); }
function classeursVus() { try { return JSON.parse(lire(cleVus())) || {}; } catch (e) { return {}; } }
export function noterVu(id, n) {
  const v = classeursVus();
  v[id + ':' + n] = Date.now();
  ecrire(cleVus(), JSON.stringify(v));
}
