/**
 * Ce qu'une carte laisse à échanger, et ce qui en manque encore.
 *
 * - **Je cherche** : un exemplaire par classeur (`runs`), et chacun des tirages
 *   que l'objectif demande — une carte détenue quatre fois peut encore manquer
 *   en Reverse. Une carte hors de l'objectif ne se cherche pas.
 * - **J'échange** : ce qui reste une fois les classeurs garnis. Le premier garde
 *   un exemplaire de chaque tirage demandé, les suivants une carte chacun : une
 *   reverse qui complète un master set n'est jamais « en trop ».
 *
 * Ce fichier ne dépend de rien : `mobile/app/tools/regles.mjs` le recopie dans
 * l'application mobile, qui compte de même sans réseau.
 *
 * @param card `held` : `{ Standard: 4 }`, dans l'ordre des tirages de la carte ;
 *             `asked` : les tirages que l'objectif demande, vide s'il s'en moque ;
 *             `inGoal` : l'objectif demande cette carte (sans objectif, toujours).
 * @returns {{ wanted: number, printings: string[], spare: number, spares: Record<string, number> }}
 */
export function tradeNeeds({ quantity, held = {}, runs = 1, asked = [], inGoal = true }) {
  const absent = asked.filter((version) => !held[version]);
  const printings = inGoal ? absent : [];
  const kept = Math.max(1, asked.length - absent.length) + runs - 1;
  const spare = Math.max(0, quantity - kept);
  return {
    wanted: inGoal ? Math.max(0, runs - quantity, printings.length) : 0,
    printings,
    spare,
    spares: spare ? sparePrintings(held, asked, kept) : {},
  };
}

/** Quels tirages partent : on garde d'abord la variété, puis ce qu'on a en plus grand nombre. */
function sparePrintings(held, asked, kept) {
  const left = { ...held };
  const names = Object.keys(left);
  const keep = [...asked.filter((version) => left[version]), ...names.filter((version) => !asked.includes(version))].slice(0, kept);
  for (const version of keep) left[version] -= 1;
  for (let i = keep.length; i < kept && names.length; i += 1) {
    left[names.reduce((most, version) => (left[version] > left[most] ? version : most))] -= 1;
  }
  return Object.fromEntries(Object.entries(left).filter(([, count]) => count > 0));
}
