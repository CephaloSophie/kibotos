/** Une adresse de retour n'est acceptée que si elle reste sur ce site. */
export function suiteSure(brute) {
  if (typeof brute !== 'string' || !brute.startsWith('/') || brute.startsWith('//') || brute.includes('\\')) return '/';
  if (brute.startsWith('/decouvrir')) return '/';
  return brute;
}
