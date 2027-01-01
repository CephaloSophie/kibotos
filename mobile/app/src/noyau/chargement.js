/** Charger la série affichée et remplir window.KIBOTOS. */
import { CLE, ecrire, lire } from './config.js';
import { BINDER_THEMES } from './couvertures.js';
import { aujourdhui } from './format.js';
import { requete } from './requete.js';
import { utilisateur } from './compte.js';
import { urlImage, versSerie } from './serie.js';
import { BOOSTER_MAX, MAX_NIVEAUX, binderAuNiveau, titreDe } from './niveaux.js';
import { construireClasseurs, noterVu } from './etageres.js';
import { cleSerie, totaux } from './totaux.js';

export function chargerDonnees() {
  return Promise.all([
    requete('/series/tracked'),
    requete('/favorites'),
    // Un serveur d'avant la 2.0.6 ne connaît pas la limite : l'écran s'en passe.
    requete('/series/binders').catch(function () { return null; })
  ]).then(function (r) {
    const limite = r[2];
    const suivies = r[0].data.map(versSerie);
    const favoris = r[1].data.map(function (f) {
      return { id: String(f._id), name: f.name, color: f.color || '#888888', count: f.cards || 0 };
    });
    if (!suivies.length) return { vide: true, favoris: favoris };

    /* Le classeur d'accueil s'ouvre au lancement ; ensuite, celui qu'on vient
       de choisir reste affiché jusqu'à la fermeture de l'application. */
    const prefere = suivies.find(function (s) { return s.accueil; });
    const cleLancement = 'kb.lance.' + cleSerie();
    try {
      if (prefere && !sessionStorage.getItem(cleLancement)) {
        ecrire(cleSerie(), prefere.id);
        ecrire(CLE.niveau + prefere.id, prefere.accueil > 1 ? String(prefere.accueil) : null);
      }
      sessionStorage.setItem(cleLancement, '1');
    } catch (e) { /* stockage refusé : le dernier classeur affiché reste */ }
    const choisie = lire(cleSerie());
    const courante = suivies.find(function (s) { return s.id === choisie; }) || suivies[0];
    return requete('/series/' + courante.id + '/deck').then(function (deck) {
      /* Le classeur n d'une série : les cartes détenues au moins n fois.
         Les écrans du thème le montrent sans le savoir : chaque carte y vaut
         max(0, quantité − (n − 1)), comme levelFields() côté serveur. */
      const maxQty = deck.cards.reduce(function (m, c) { return Math.max(m, c.qty || 0); }, 0);
      let niveau = Math.max(1, Math.min(MAX_NIVEAUX, Number(lire(CLE.niveau + courante.id)) || 1));
      if (niveau > Math.max(courante.runs || 1, maxQty)) niveau = 1;
      const cartes = deck.cards.map(function (c) {
        return {
          id: String(c.id), index: c.index, number: c.number, identifier: c.identifier || null, name: c.name,
          rarity: c.rarity || '—', illustrator: c.illustrator || '—',
          price: c.price || 0, image: urlImage(c.image), qty: Math.max(0, c.qty - (niveau - 1)), qtyTotale: c.qty,
          // Tirages : ceux qui existent, combien j'en ai de chacun, et les objectifs qui les demandent.
          versions: c.versions || [], tirages: c.held || {}, buts: c.goals || [],
          favorites: c.favorites, firstAt: c.firstAt, lastAt: c.lastAt
        };
      });
      const t = totaux(cartes);
      // L'exemple de saisie (« 51/103 » dans les maquettes) suit la série affichée.
      const ex = cartes.find(function (c) { return c.index === 51; }) || cartes[Math.floor(cartes.length / 2)] || { index: 1, name: '' };
      Object.assign(courante, {
        owned: t.ownedDistinct, ownedQty: t.ownedQty, valueEur: t.valueEur, total: cartes.length, levels: deck.series.levels || courante.levels,
        buts: deck.series.goals || [], but: deck.series.goal || null, binder: binderAuNiveau(courante, niveau),
        dos: deck.series.dos ? urlImage(deck.series.dos) : null,
        // Ce que la caméra lit en bas des cartes : code, langue, total imprimé.
        code: deck.series.code || courante.code, language: deck.series.language || null, printedTotal: deck.series.printedTotal || null
      });
      // La série affichée en tête : les maquettes lisent la première série réelle.
      noterVu(courante.id, niveau);
      const series = [courante].concat(suivies.filter(function (s) { return s !== courante; }));
      const booster = deck.series.booster || courante.booster;
      const classeurs = construireClasseurs(series, courante, niveau, true);
      // Les thèmes lisent les couvertures par leur clé : les couleurs libres en font partie.
      const libres = classeurs.map(function (c) { return c.couverture; }).filter(function (t) { return t.key[0] === '#'; });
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
