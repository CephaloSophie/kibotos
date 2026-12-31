/** Une ou deux pages, et leur taille : ce que la fenêtre permet en gardant le texte lisible. */
export function mesurer() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const telephone = vw < 640;
  const haut = telephone ? 56 : 72;
  const bas = telephone ? 68 : 60;
  // Double page : deux pages, les intercalaires qui dépassent des deux côtés, le carton qui déborde.
  const pwDouble = Math.min((vw - 56) / 2.26, (vh - haut - bas - 20) / (1.4 * 1.05));
  if (vw >= 900 && pwDouble >= 340) return { mode: 'double', pw: Math.floor(pwDouble), ph: Math.floor(pwDouble * 1.4), telephone };
  const onglets = telephone ? 30 : 40;
  const largeur = vw - (telephone ? 12 : 56) - onglets;
  const hauteur = vh - haut - bas - (telephone ? 10 : 28);
  let pw = Math.min(largeur, 600);
  const ph = Math.min(hauteur, pw * 1.85);
  if (ph < pw * 1.2) pw = Math.max(280, Math.floor(ph / 1.2));
  return { mode: 'simple', pw: Math.floor(pw), ph: Math.floor(ph), telephone };
}
