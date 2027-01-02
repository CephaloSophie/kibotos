import { couleursDe, SECTIONS } from '../../classeur/sections.js';

/** Une feuille du classeur : plastique noir, pochettes, et la couleur de sa section. */
export function Page({ id, section, children, className = '' }) {
  const { fond, texte } = couleursDe(section);
  return (
    <div
      className={`page page--${id} ${className}`}
      style={{ '--teinte': fond, '--encre': texte, '--lettre': `'${SECTIONS[section].lettre}'` }}
    >
      {children}
    </div>
  );
}
