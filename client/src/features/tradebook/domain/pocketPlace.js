/** « tome 2, page 4, pochette 2 » ; vide pour une carte que le classeur ne range pas. */
export function pocketPlace(pocket, { pockets, volumePages, volumes }) {
  if (!pocket || !pockets) return '';
  const page = Math.floor((pocket - 1) / pockets);
  const volume = volumes > 1 ? `tome ${Math.floor(page / volumePages) + 1}, ` : '';
  return `${volume}page ${(volumes > 1 ? page % volumePages : page) + 1}, pochette ${((pocket - 1) % pockets) + 1}`;
}
