/** Un dos de carte, dessiné pour Kibôtos : aucun visuel ne vient d'un éditeur. */
export function DosDeCarte() {
  return (
    <svg className="dos-carte" viewBox="0 0 63 88" aria-hidden="true">
      <rect width="63" height="88" rx="3.4" fill="#22304f" />
      <rect x="3" y="3" width="57" height="82" rx="2" fill="none" stroke="#c9a45c" strokeWidth=".8" />
      <path d="M31.5 18 53 44 31.5 70 10 44Z" fill="#2c3f69" stroke="#c9a45c" strokeWidth=".8" />
      <text x="31.5" y="52" textAnchor="middle" fontSize="23" fontWeight="700" fill="#e7c97f">Ω</text>
    </svg>
  );
}
