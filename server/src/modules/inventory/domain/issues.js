/**
 * Les soucis qu'on cherche dans une collection, du plus gênant au simple
 * signalement. Chaque règle dit ce qu'elle est et trouve ses cartes dans l'état
 * chargé une fois pour toutes (`services/loadInventoryState.js`).
 *
 * On ne corrige rien ici : on montre. C'est le pointage ou une correction
 * manuelle qui tranche, parce qu'une divergence peut venir de la vraie vie
 * (carte prêtée, carte retrouvée) autant que d'une erreur de saisie.
 */
const SHOWN = 50;
const SEVERITIES = ['erreur', 'attention', 'info'];

const described = (item) => ({
  cardId: item.cardId,
  seriesId: item.seriesId,
  number: item.card?.number ?? '—',
  name: item.card?.name ?? 'Carte inconnue',
  quantity: item.quantity,
});
const itemsWhere = (test) => (state) => state.items.filter((item) => test(item, state)).map(described);

/** Doubles dormants : de quoi refaire la série une fois de plus. */
function remakeableSeries({ userSeries }) {
  return userSeries.filter((series) => (series.runs ?? 1) < 2).flatMap((series) => {
    const second = (series.stats?.levels ?? []).find((level) => level.level === 2);
    return second?.owned > 0
      ? [{ seriesId: series.seriesId, number: series.name, name: `${second.owned} cartes en double`, quantity: second.owned }]
      : [];
  });
}

const isOpenGap = (line) => Number.isInteger(line.counted) && line.counted !== line.expected && !line.resolved;

const openGaps = ({ unresolvedSessions }) => unresolvedSessions.flatMap((session) => (session.lines ?? [])
  .filter(isOpenGap)
  .map((line) => ({
    cardId: line.cardId,
    number: line.number,
    name: line.name,
    quantity: line.counted,
    expected: line.expected,
    session: session.seriesName ?? 'Inventaire',
  })));

const declaredLosses = ({ losses }) => losses.map(({ out, at }) => ({
  cardId: out.cardId,
  seriesId: out.seriesId,
  number: out.card?.number ?? '—',
  name: out.card?.name ?? 'Carte',
  quantity: out.quantity,
  at,
}));

export const ISSUES = [
  {
    kind: 'carte-absente',
    severity: 'erreur',
    label: 'Cartes possédées qui n\'existent plus au catalogue',
    detail: 'La série a sans doute été réimportée ou supprimée. Ces lignes ne peuvent plus être valorisées.',
    find: itemsWhere((item, { cardById }) => !cardById.has(String(item.cardId))),
  },
  {
    kind: 'serie-absente',
    severity: 'erreur',
    label: 'Cartes rattachées à une série disparue',
    detail: 'La série n\'existe plus : la carte ne figure dans aucun classeur.',
    find: itemsWhere((item, { seriesIds }) => !seriesIds.has(String(item.seriesId))),
  },
  {
    kind: 'exemplaires-incoherents',
    severity: 'erreur',
    label: 'Quantité et exemplaires datés qui ne concordent pas',
    detail: 'Le nombre d\'exemplaires enregistrés diffère de la quantité annoncée.',
    find: itemsWhere((item) => (item.copies?.length ?? 0) !== item.quantity),
  },
  {
    kind: 'valeur-desynchronisee',
    severity: 'attention',
    label: 'Valeurs figées différentes du catalogue',
    detail: 'La copie gardée dans votre collection n\'a pas la même valeur que la carte au catalogue.',
    find: itemsWhere((item, { cardById }) => {
      const card = cardById.get(String(item.cardId));
      return card && (card.priceEur ?? null) !== (item.card?.priceEur ?? null);
    }),
  },
  {
    kind: 'sans-valeur',
    severity: 'attention',
    label: 'Cartes possédées sans valeur connue',
    detail: 'Elles ne comptent pour rien dans la valorisation de votre collection.',
    find: itemsWhere((item) => (item.card?.priceEur ?? null) === null),
  },
  {
    kind: 'serie-non-suivie',
    severity: 'info',
    label: 'Cartes possédées dans une série non suivie',
    detail: 'Elles comptent dans vos totaux mais n\'apparaissent pas dans « Mes séries ».',
    find: itemsWhere((item, { userSeriesById }) => {
      const series = userSeriesById.get(String(item.seriesId));
      return series && !series.tracked;
    }),
  },
  {
    kind: 'refaisable',
    severity: 'info',
    label: 'Séries que vos doubles permettraient de refaire',
    detail: 'Déclarez-les dans les réglages de la série pour les suivre comme un deuxième classeur.',
    find: remakeableSeries,
  },
  {
    kind: 'ecart-pointage',
    severity: 'erreur',
    label: 'Écarts constatés au pointage et non tranchés',
    detail: 'Comptés sur place, ils ne correspondent pas à ce que dit l\'application.',
    find: openGaps,
  },
  {
    kind: 'perte',
    severity: 'attention',
    label: 'Cartes déclarées perdues',
    detail: 'Retirées de la collection après un pointage ou une déclaration.',
    find: declaredLosses,
  },
];

/** Les soucis présents, les plus graves puis les plus nombreux d'abord, et leur compte par gravité. */
export function findIssues(state) {
  const issues = ISSUES
    .map(({ find, ...issue }) => ({ issue, cards: find(state) }))
    .filter(({ cards }) => cards.length)
    .map(({ issue, cards }) => ({ ...issue, count: cards.length, cards: cards.slice(0, SHOWN) }))
    .sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || b.count - a.count);
  const total = (severity) => issues.filter((i) => i.severity === severity).reduce((n, i) => n + i.count, 0);
  return { issues, totals: { erreurs: total('erreur'), attentions: total('attention'), infos: total('info') } };
}
