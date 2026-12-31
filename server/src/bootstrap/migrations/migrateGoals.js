import { col } from '../../core/database/collections.js';
import { audit, diff } from '../../modules/audit/services/audit.js';
import { rangesOf } from '../../modules/series/domain/goalRanges.js';
import { refreshSeriesCatalog } from '../../modules/series/services/catalogStats.js';

/*
 * Objectifs des deux séries Pokémon du catalogue : set principal, master set,
 * master ultra set. Aucune définition officielle n'existe ; les nombres
 * viennent des listes publiées, recoupées avec le dépôt ouvert TCGdex
 * (docs/regles-metier.md, « Objectifs d'une série »).
 *
 * Une fois par série, et seulement là où rien n'est réglé : ce que le
 * back-office a décidé ne s'écrase pas. La marque n'est posée que si la série
 * existe — importée plus tard, elle recevra ses objectifs.
 */
export const MARQUE_OBJECTIFS = 'objectifs-2.7.0';

const PLANS = [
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

/** Positions des cartes numérotées « n/total », et parmi elles celles jusqu'au total imprimé. */
function numbered(cards, printed) {
  const found = cards
    .map((card) => ({ index: card.index, parts: String(card.number ?? '').match(/^(\d{1,4})\/(\d{1,4})$/) }))
    .filter(({ parts }) => parts && Number(parts[2]) === printed);
  return {
    all: found.map(({ index }) => index),
    main: found.filter(({ parts }) => Number(parts[1]) <= printed).map(({ index }) => index),
  };
}

/** Nomme l'illustrateur des cartes qui n'en ont pas ; rend les changements, pour le journal. */
async function fillIllustrators(cards, illustrators) {
  const changes = [];
  for (const card of cards) {
    const illustrator = illustrators[card.index];
    if (!illustrator || (card.illustrator && card.illustrator !== '—')) continue;
    await col.cards().updateOne({ _id: card._id }, { $set: { illustrator } });
    await col.items().updateMany({ cardId: card._id }, { $set: { 'card.illustrator': illustrator } });
    changes.push({ field: `illustrateur ${card.number}`, from: card.illustrator ?? null, to: illustrator });
  }
  return changes;
}

/** Ce qui manque à la série, et rien de ce qui est déjà réglé. */
function missingSettings(series, cards, plan) {
  const found = numbered(cards, plan.printed);
  return {
    ...(!series.goals?.length && found.main.length ? { goals: plan.goals(found) } : {}),
    ...(series.releaseDate ? {} : { releaseDate: new Date(plan.releaseDate) }),
  };
}

async function migrateSeries(plan) {
  const _id = `${MARQUE_OBJECTIFS}-${plan.code}`;
  if (await col.migrations().findOne({ _id })) return null;
  const series = await col.series().findOne({
    ownerId: null, language: 'FR', printedTotal: plan.printed, $or: [{ code: plan.code }, { setNumber: plan.code }],
  });
  if (!series) return null;

  const cards = await col.cards().find({ seriesId: series._id }, { projection: { index: 1, number: 1, illustrator: 1 } }).toArray();
  const set = missingSettings(series, cards, plan);
  const changes = [
    ...diff(series, { ...series, ...set }, ['goals', 'releaseDate']),
    ...await fillIllustrators(cards, plan.illustrators),
  ];

  if (changes.length) {
    if (Object.keys(set).length) await col.series().updateOne({ _id: series._id }, { $set: set });
    await refreshSeriesCatalog(series._id);
    await audit(null, 'series.update', { type: 'series', id: series._id, label: series.name }, {
      changes, comment: 'Passage à la 2.7.0 : set principal, master set et master ultra set de la série.',
    });
  }
  await col.migrations().updateOne({ _id }, { $setOnInsert: { at: new Date(), changes: changes.length } }, { upsert: true });
  return set.goals ? series.name : null;
}

export async function migrateGoals() {
  const names = [];
  for (const plan of PLANS) names.push(await migrateSeries(plan));
  return { series: names.filter(Boolean) };
}
