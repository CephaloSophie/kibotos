/** Set principal, master set, master ultra set : le classeur affiché suit l'objectif. */
import { requete } from './requete.js';
import { construireClasseurs } from './etageres.js';
import { demande, tiragesManquants, tiragesTenus } from './tirages.js';
import { totaux } from './totaux.js';
import { carte } from './lot.js';
import { echec } from './ecritures.js';
import { sons } from './sons.js';

/* Objectifs : set principal, master set, master ultra set.
   Le serveur dit quelles cartes et quels tirages chacun demande (modules/series/domain/goals.js) ;
   le noyau en refait le compte ici, sur les cartes déjà chargées : l'écran répond tout de
   suite, sans réseau, et reste juste après un ajout. Mêmes règles : un exemplaire dont on
   n'a rien dit vaut le premier tirage de la carte ; les tirages ne se comptent que dans le
   classeur 1. Les thèmes ne lisent que KB.objectifs. */
const SERIE_ENTIERE = { key: null, name: 'Toute la série', short: 'Série', note: 'Chaque carte compte une fois' };
export const surObjectif = [];
export function serieAffichee() { const K = window.KIBOTOS; return K && K.series && K.series[0]; }

function compterObjectif(but) {
  const K = window.KIBOTOS, r = { cartes: 0, total: 0, owned: 0 };
  K.cards.forEach(function (c) {
    const v = demande(c, but.key);
    if (!v) return;
    const n = v.length > 1 && !(K.niveau > 1) ? v.length : 1;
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

let rangees = null, rangeesDe = null;
export const objectifs = {
  /** Les objectifs de la série affichée, « Toute la série » en tête ; [] si l'administration n'en a pas donné. */
  liste: function () {
    const s = serieAffichee();
    return s && s.buts.length ? [SERIE_ENTIERE].concat(s.buts).map(compterObjectif) : [];
  },
  /** Celui qu'on poursuit : { cle, nom, court, note, cartes, total, owned, manque, pct }. cle null = toute la série. */
  actif: function () {
    const s = serieAffichee();
    return compterObjectif((s.but && s.buts.find(function (g) { return g.key === s.but; })) || SERIE_ENTIERE);
  },
  /** Les cartes du classeur, dans l'ordre des pochettes : toutes, ou celles de l'objectif. */
  cartes: function () {
    const K = window.KIBOTOS, but = serieAffichee().but || null;
    if (!rangees || rangeesDe !== K.cards || rangees.but !== but) {
      rangees = { but: but, cartes: but ? K.cards.filter(function (c) { return demande(c, but); }) : K.cards };
      rangeesDe = K.cards;
    }
    return rangees.cartes;
  },
  /** La page du classeur où se trouve une carte ; null si l'objectif ne la demande pas. */
  page: function (index) {
    const p = KB.classeur.place(index);
    return p && p.page;
  },
  /** La carte d'après (sens 1) ou d'avant (-1) : dans l'objectif si elle en fait partie, sinon dans la série ; null au bout. */
  voisine: function (ref, sens) {
    const c = carte(ref);
    let liste = objectifs.cartes(), i = liste.indexOf(c);
    if (i < 0) { liste = window.KIBOTOS.cards; i = liste.indexOf(c); }
    return i < 0 ? null : liste[i + sens] || null;
  },
  /** Les tirages qui manquent à une carte qu'on a déjà : ['Reverse'], ou []. */
  manque: function (ref) { const c = carte(ref); return c ? tiragesManquants(c, serieAffichee().but || null) : []; },
  /** Reste-t-il quelque chose à trouver sur cette carte, pour l'objectif poursuivi ? */
  aTrouver: function (ref) {
    const c = carte(ref), but = serieAffichee().but || null;
    return !!c && !!demande(c, but) && (!(c.qty > 0) || tiragesManquants(c, but).length > 0);
  },
  /** Les tirages d'une carte et combien j'en ai : [{ nom, n, manque }] ; [] si elle n'en a qu'un. */
  tirages: function (ref) {
    const c = carte(ref);
    if (!c || (c.versions || []).length < 2) return [];
    const tenus = tiragesTenus(c, Math.max(c.qtyTotale || 0, c.qty || 0)), manquants = objectifs.manque(c);
    return c.versions.map(function (v) { return { nom: v, n: tenus[v] || 0, manque: manquants.indexOf(v) >= 0 }; });
  },
  /** Combien peuvent partir, tous classeurs garnis : la règle du carnet d'échange. Pour une pochette
      à part (c.tirage), ceux de ce tirage. */
  enTrop: function (c) {
    const s = serieAffichee(), v = demande(c, s.but || null), vraie = carte(c.index), tenus = {};
    const q = vraie.qtyTotale === undefined ? vraie.qty : vraie.qtyTotale;
    if ((c.versions || []).length > 1) { const t = tiragesTenus(vraie, q); c.versions.forEach(function (x) { if (t[x]) tenus[x] = t[x]; }); }
    const r = window.KBRegles.tradeNeeds({ quantity: q, held: tenus, runs: s.runs || 1, asked: v || [], inGoal: !!v });
    return c.tirage ? r.spares[c.tirage] || 0 : r.spare;
  },
  /** Poursuivre un autre objectif (null : toute la série). L'écran se redessine aussitôt. */
  choisir: function (cle) {
    const s = serieAffichee(), avant = pageAffichee();
    cle = cle || null;
    if (!s || (s.but || null) === cle) return;
    s.but = cle;
    majEtageres(s);
    sons.jouer('ecran');
    const envoi = requete('/series/' + s.id, { methode: 'PATCH', corps: { goal: cle } }).catch(echec);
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
export function pageAffichee() {
  const m = location.hash.match(/^#\/classeur\/(\d+)/);
  return (m && KB.classeur.cartes(Math.min(KB.classeur.pages(), Number(m[1])))[0]) || null;
}
export function redessiner(raison, carteVue, envoi) {
  if (!surObjectif.length) { envoi.then(function () { location.reload(); }); return; }
  let page = 1;
  if (carteVue) {
    const liste = objectifs.cartes(), i = liste.findIndex(function (c) { return c.index >= carteVue.index; });
    page = objectifs.page(liste.length ? liste[i < 0 ? liste.length - 1 : i].index : 0) || 1;
  }
  surObjectif.forEach(function (fn) { fn({ raison: raison, page: page }); });
}
/** Les étagères gardent leurs objets : seuls les chiffres de la série affichée changent. */
export function majEtageres(s) {
  const K = window.KIBOTOS, frais = construireClasseurs([s], s, K.niveau, false).concat(construireClasseurs([s], s, K.niveau, true));
  (K.mesSeries || []).concat(K.mesClasseurs || []).forEach(function (c) {
    const f = frais.find(function (x) { return x.cle === c.cle && x.niveau === c.niveau; });
    if (f) { c.owned = f.owned; c.total = f.total; c.pct = f.pct; c.objectif = f.objectif; }
    // Le classeur ouvert se recompte sur les cartes en mémoire : juste, même après un ajout.
    if (c.id === s.id && (c.niveau || 1) === K.niveau) {
      const a = objectifs.actif(), t = totaux(K.cards);
      c.owned = a.owned; c.total = a.total; c.pct = Math.floor(a.pct);
      // Un classeur tient un exemplaire par pochette ; la série, tous ses exemplaires.
      c.ownedQty = c.niveau ? t.ownedDistinct : t.ownedQty;
      c.valueEur = c.niveau ? totaux(K.cards.map(function (x) { return { price: x.price, qty: Math.min(1, x.qty) }; })).valueEur : t.valueEur;
    }
  });
}
