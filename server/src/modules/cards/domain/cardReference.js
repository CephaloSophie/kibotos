/**
 * Analyse une référence saisie par l'utilisateur : « 51/103 », « 51 », « 103-51 »,
 * « DLR 51 » ou un nom de carte.
 */
export function parseCardRef(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { kind: 'empty' };

  let m = text.match(/^(\d{1,4})\s*[/\-:]\s*([A-Za-z0-9]{1,8})$/);
  if (m) return { kind: 'ref', index: Number(m[1]), setToken: m[2] };

  m = text.match(/^([A-Za-z]{2,6})\s*[-/ ]\s*(\d{1,4})$/);
  if (m) return { kind: 'code', code: m[1].toUpperCase(), index: Number(m[2]) };

  m = text.match(/^(\d{1,4})$/);
  if (m) return { kind: 'index', index: Number(m[1]) };

  return { kind: 'name', name: text };
}
