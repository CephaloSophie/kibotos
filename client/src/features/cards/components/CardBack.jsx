/*
 * Dos de carte, dessiné.
 *
 * Le projet n'autorise aucun visuel venu d'ailleurs : ce dos est donc tracé en
 * SVG, dans l'esprit d'un dos de carte à collectionner — un médaillon centré
 * sur un fond sombre bordé de clair — sans reprendre l'illustration officielle.
 *
 * Une série peut fournir le sien : s'il existe un fichier `dos` dans son
 * dossier d'images, le serveur le renvoie et c'est lui qui s'affiche.
 */
export function CardBack({ src, className = '', title }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        title={title}
        loading="lazy"
        className={`size-full rounded-[inherit] object-cover ${className}`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 100 140"
      preserveAspectRatio="xMidYMid slice"
      role="presentation"
      className={`size-full rounded-[inherit] ${className}`}
    >
      <defs>
        <linearGradient id="cb-field" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="55%" stopColor="#172554" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id="cb-glow" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="100" height="140" fill="url(#cb-field)" />
      <rect x="3" y="3" width="94" height="134" rx="6" fill="none" stroke="#fcd34d" strokeWidth="2.5" opacity="0.85" />
      <rect x="7.5" y="7.5" width="85" height="125" rx="4" fill="none" stroke="#1d4ed8" strokeWidth="1" opacity="0.7" />
      <rect x="7.5" y="7.5" width="85" height="125" rx="4" fill="url(#cb-glow)" />

      {/* Médaillon central */}
      <circle cx="50" cy="66" r="25" fill="#0b1220" stroke="#fcd34d" strokeWidth="1.6" opacity="0.95" />
      <path d="M25 66a25 25 0 0 1 50 0z" fill="#38bdf8" opacity="0.9" />
      <path d="M25 66a25 25 0 0 0 50 0z" fill="#e2e8f0" opacity="0.92" />
      <rect x="25" y="64.4" width="50" height="3.2" fill="#0b1220" />
      <circle cx="50" cy="66" r="8.4" fill="#0b1220" />
      <circle cx="50" cy="66" r="5.4" fill="#f8fafc" />

      {/* Reflets du plastique */}
      <path d="M0 0 L38 0 L0 54 Z" fill="#ffffff" opacity="0.05" />
      <path d="M100 140 L66 140 L100 94 Z" fill="#ffffff" opacity="0.04" />
    </svg>
  );
}
