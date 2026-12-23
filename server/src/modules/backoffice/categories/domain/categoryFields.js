import { HttpError } from '../../../../core/http/HttpError.js';
import { slugify } from '../../../../core/text.js';

const COLOR_RX = /^#[0-9a-f]{6}$/i;

export function readFields(body, current = {}) {
  const next = {};
  if (body.name !== undefined) {
    next.name = String(body.name).trim().slice(0, 60);
    if (!next.name) throw new HttpError(400, 'Donnez un nom à la catégorie');
  }
  if (body.slug !== undefined || (next.name && !current.slug)) {
    next.slug = slugify(body.slug || next.name);
    if (!next.slug) throw new HttpError(400, 'Identifiant de catégorie invalide');
  }
  if (body.description !== undefined) next.description = String(body.description ?? '').trim().slice(0, 300) || null;
  // Qui édite ces cartes : The Pokémon Company, Konami, Panini, Topps…
  if (body.publisher !== undefined) next.publisher = String(body.publisher ?? '').trim().slice(0, 60) || null;
  if (body.icon !== undefined) next.icon = String(body.icon ?? '').trim().slice(0, 8) || null;
  if (body.color !== undefined) {
    if (body.color && !COLOR_RX.test(body.color)) throw new HttpError(400, 'Couleur attendue au format #rrggbb');
    next.color = body.color || null;
  }
  if (body.order !== undefined) next.order = Math.max(0, Math.min(9999, Number.parseInt(body.order, 10) || 0));
  return next;
}
