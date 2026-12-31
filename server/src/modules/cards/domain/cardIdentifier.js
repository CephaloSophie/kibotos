/**
 * Identifiant d'une carte, écrit comme en bas des cartes Pokémon : code de la
 * série, langue, numéro imprimé — « DLR-fr-007/103 ». Toute série qui a un
 * code (à défaut son numéro de série), une langue et des numéros en reçoit.
 * L'application mobile le reconstitue à partir de ce que lit la caméra.
 */
export function identifierPrefix(series) {
  const code = String(series?.code || series?.setNumber || '').replace(/\s+/g, '').toUpperCase();
  const language = String(series?.language || '').replace(/\s+/g, '').toLowerCase();
  return code && language ? `${code}-${language}` : null;
}

export function cardIdentifier(series, number) {
  const prefix = identifierPrefix(series);
  const printed = String(number ?? '').replace(/\s+/g, '');
  return prefix && printed ? `${prefix}-${printed}` : null;
}
