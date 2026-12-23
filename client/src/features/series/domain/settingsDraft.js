const BOOSTER_MAX = 50;
const boosterOf = (series) => ({
  size: series.booster?.size ?? BOOSTER_MAX,
  countRepeats: !!series.booster?.countRepeats,
});

/** Les réglages d'une série tels qu'on commence à les modifier. */
export function settingsDraft(series) {
  const covers = Object.fromEntries(Object.entries(series.covers ?? {}).map(([level, cover]) => [level, { ...cover }]));
  // La couverture du classeur n° 1 porte aussi la couleur de la série (`theme`).
  covers['1'] = { ...covers['1'], theme: series.theme ?? null };
  return {
    alias: series.alias ?? '',
    name: series.name ?? '',
    runs: Math.max(1, series.runs ?? 1),
    labels: { ...series.runLabels },
    covers,
    booster: boosterOf(series),
    accueil: series.accueil ?? 0,
  };
}

/** Couleur de la série et couvertures, séparées comme le serveur les attend. */
function splitCovers({ covers }) {
  const { theme = null, ...first } = covers['1'] ?? {};
  return { theme, covers: { ...covers, 1: first } };
}

/** La série telle qu'elle sera enregistrée : les aperçus suivent chaque réglage en cours. */
export const previewOf = (series, draft) => ({
  ...series,
  alias: draft.alias || null,
  name: series.custom ? draft.name || series.name : series.name,
  runLabels: draft.labels,
  ...splitCovers(draft),
});

/** Ce qu'il faut envoyer : le booster, l'accueil et le nom seulement s'ils ont changé. */
export function settingsPatch(series, draft) {
  const booster = boosterOf(series);
  const boosterChanged = series.custom
    && (draft.booster.size !== booster.size || draft.booster.countRepeats !== booster.countRepeats);
  // Un classeur d'accueil au-delà du nombre de fois retombe sur le dernier.
  const accueil = draft.accueil ? Math.min(draft.accueil, draft.runs) : 0;
  const accueilChanged = series.tracked && accueil !== (series.accueil ?? 0);
  const name = draft.name.trim();
  return {
    alias: draft.alias,
    runs: draft.runs,
    runLabels: draft.labels,
    ...splitCovers(draft),
    ...(boosterChanged ? { booster: draft.booster } : {}),
    ...(accueilChanged ? { accueil: accueil || null } : {}),
    ...(series.custom && name && name !== series.name ? { name } : {}),
  };
}
