import { col } from './db.js';
import { audit, diff } from './audit.js';
import { rangesOf } from './goals.js';
import { refreshSeriesCatalog } from './user-stats.js';

/*
 * Objectifs des deux séries Pokémon du catalogue (2.5.0) : set principal,
 * master set, master ultra set. Aucune définition officielle n'existe ; les
 * nombres viennent des listes publiées, recoupées avec le dépôt ouvert TCGdex
 * (docs/regles-metier.md, « Objectifs d'une série »).
 *
 * Une fois par série, et seulement là où rien n'est réglé : ce que
 * l'administration a décidé ne s'écrase pas. La marque n'est posée que si la
 * série existe — importée plus tard, elle recevra ses objectifs.
 */
export const MARQUE_OBJECTIFS = 'objectifs-2.5.0';

/** Positions des cartes numérotées « n/total », et parmi elles celles jusqu'au total imprimé. */
function numbered(cards, printed) {
  const all = [];
  for (const c of cards) {
    const m = String(c.number ?? '').match(/^(\d{1,4})\/(\d{1,4})$/);
    if (m && Number(m[2]) === printed) all.push({ index: c.index, n: Number(m[1]) });
  }
  return { all: all.map((c) => c.index), main: all.filter((c) => c.n <= printed).map((c) => c.index) };
}

export const SERIES_OBJECTIFS = [
  {
    code: 'DLR',
    printed: 103,
    releaseDate: '2026-11-06',
    // Les trois cartes dorées et étrangères n'avaient pas d'illustrateur dans la source d'origine.
    illustrators: { 132: '5ban Graphics', 133: '5ban Graphics', 134: '5ban Graphics' },
    goals: ({ main }) => [
      { key: 'principal', cards: rangesOf(main), versions: null, note: 'Les 103 cartes du set imprimé' },
      { key: 'master', cards: '*', versions: ['Standard', 'Reverse'], note: 'Secrètes comprises, et la reverse de chaque carte qui en a une' },
      { key: 'ultra', cards: '*', versions: '*', note: 'Le master set et tous les tirages spéciaux : tampons, non holo' },
    ],
  },
  {
    code: '30C',
    printed: 128,
    releaseDate: '2026-09-16',
    illustrators: {},
    goals: ({ main, all }) => [
      { key: 'principal', cards: rangesOf(main), versions: null, note: 'Les 128 cartes du set imprimé' },
      { key: 'master', cards: rangesOf(all), versions: null, note: 'Toutes les cartes numérotées, secrètes comprises ; cette série n\'a pas de reverse' },
      { key: 'ultra', cards: '*', versions: null, note: 'Le master set, les Mew RGB et la Collection Classique' },
    ],
  },
];

async function migrateOne(plan) {
  const mark = `${MARQUE_OBJECTIFS}-${plan.code}`;
  if (await col.migrations().findOne({ _id: mark })) return null;
  const series = await col.series().findOne({
    ownerId: null, language: 'FR', printedTotal: plan.printed, $or: [{ code: plan.code }, { setNumber: plan.code }],
  });
  if (!series) return null;

  const cards = await col.cards().find({ seriesId: series._id }, { projection: { index: 1, number: 1, illustrator: 1 } }).toArray();
  const found = numbered(cards, plan.printed);
  const set = {};
  if (!series.goals?.length && found.main.length) set.goals = plan.goals(found);
  if (!series.releaseDate) set.releaseDate = new Date(plan.releaseDate);
  const changes = diff(series, { ...series, ...set }, ['goals', 'releaseDate']);

  for (const card of cards) {
    const illustrator = plan.illustrators[card.index];
    if (!illustrator || (card.illustrator && card.illustrator !== '—')) continue;
    await col.cards().updateOne({ _id: card._id }, { $set: { illustrator } });
    await col.items().updateMany({ cardId: card._id }, { $set: { 'card.illustrator': illustrator } });
    changes.push({ field: `illustrateur ${card.number}`, from: card.illustrator ?? null, to: illustrator });
  }

  if (changes.length) {
    if (Object.keys(set).length) await col.series().updateOne({ _id: series._id }, { $set: set });
    await refreshSeriesCatalog(series._id);
    await audit(null, 'series.update', { type: 'series', id: series._id, label: series.name }, {
      changes, comment: 'Passage à la 2.5.0 : set principal, master set et master ultra set de la série.',
    });
  }
  await col.migrations().updateOne({ _id: mark }, { $setOnInsert: { at: new Date(), changes: changes.length } }, { upsert: true });
  return set.goals ? series.name : null;
}

export async function migrateGoals() {
  const names = [];
  for (const plan of SERIES_OBJECTIFS) {
    const name = await migrateOne(plan);
    if (name) names.push(name);
  }
  return { series: names };
}
