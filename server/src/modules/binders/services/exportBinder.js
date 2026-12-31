import { Reply } from '../../../core/http/Reply.js';
import { slugFor } from '../../../core/text.js';
import { buildBinder } from './buildBinderFile.js';

/** Le classeur d'une série, à enregistrer ; `?images=1` embarque les visuels d'une série privée. */
export async function exportBinder({ user, params, query }) {
  const images = query.images === '1' || query.images === 'base64';
  const { binder, series } = await buildBinder(user, params.seriesId, { images });
  const name = `classeur-${series.setNumber}-${slugFor(series.name)}`.slice(0, 80);
  return Reply.download(`${name}.json`, binder);
}
