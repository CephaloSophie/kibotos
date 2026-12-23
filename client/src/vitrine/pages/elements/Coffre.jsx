export function Coffre({ className }) {
  // Le coffre de κιβωτός, au trait : un couvercle bombé, une serrure, deux pentures.
  return (
    <svg className={className} viewBox="0 0 64 56" aria-hidden="true">
      <path d="M8 22c0-9 10.5-15 24-15s24 6 24 15" />
      <path d="M6 22h52v28H6z" />
      <path d="M6 30h52" />
      <path d="M18 7.8V22M46 7.8V22" opacity=".55" />
      <path d="M28.5 30v7.5h7V30" />
      <circle cx="32" cy="41.5" r="2.2" />
      <path d="M32 43.7v3.3" />
    </svg>
  );
}
