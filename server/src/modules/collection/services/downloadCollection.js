import { Reply } from '../../../core/http/Reply.js';
import { exportCollection } from './buildCollectionExport.js';

/** Sauvegarde complète de la collection, au format réimportable. */
export async function downloadCollection({ user, query }) {
  const data = await exportCollection(user);
  if (query.download === '0') return data;
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return new Reply(data, { headers: { 'Content-Disposition': `attachment; filename="ma-collection-${stamp}.json"` } });
}
