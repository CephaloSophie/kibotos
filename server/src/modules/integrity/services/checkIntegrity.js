import { getDb } from '../../../core/database/connection.js';
import { RULES } from '../../../core/database/schemas.js';
import { CONTRADICTIONS } from '../domain/contradictions.js';

const SAMPLE = 5;

/** Ce qu'une vérification rend : combien de documents, et les premiers, pour aller les voir. */
const COUNTED = [{
  $facet: {
    total: [{ $count: 'n' }],
    sample: [{ $limit: SAMPLE }, { $project: { _id: 1 } }],
  },
}];

/** Les documents d'avant une règle de core/database/schemas.js : MongoDB ne les a jamais vérifiés. */
const beforeRules = Object.entries(RULES).map(([from, rule]) => ({
  label: `Documents de « ${from} » que la règle de leur collection refuserait`,
  from,
  pipeline: [{ $match: { $nor: [rule] } }],
}));

/**
 * Relit toute une base et dit ce qui s'y contredit. Ne corrige rien, n'écrit
 * rien : une donnée de collection ne se répare pas sans son propriétaire.
 */
export async function checkIntegrity(db = getDb()) {
  return Promise.all([...beforeRules, ...CONTRADICTIONS].map(async ({ label, from, pipeline }) => {
    const [found] = await db.collection(from).aggregate([...pipeline, ...COUNTED], { allowDiskUse: true }).toArray();
    return { label, count: found.total[0]?.n ?? 0, sample: found.sample.map((d) => String(d._id)) };
  }));
}
