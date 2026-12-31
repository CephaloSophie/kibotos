export const RARITY_TONE = (rarity = '') => {
  const r = rarity.toLowerCase();
  if (r.includes('hyper') || r.includes('spécial')) return 'violet';
  if (r.includes('illustration') || r.includes('ultra')) return 'aqua';
  if (r.includes('double') || r.includes('holo')) return 'volt';
  return 'neutral';
};
