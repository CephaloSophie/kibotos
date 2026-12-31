/** Les tirages qui ont chacun leur pochette : ceux que l'objectif demande, tous ceux de la carte sans objectif. */
export function pocketPrintings(card, goal) {
  if (!goal) return card.versions ?? [];
  const asked = card.goals?.find((g) => g.k === goal)?.v ?? [];
  return (card.versions ?? []).filter((version) => asked.includes(version));
}
