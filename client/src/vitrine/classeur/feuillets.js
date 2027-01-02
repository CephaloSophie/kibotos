import { CARTONS, DEBUT_SECTION, dernierEtat, FEUILLETS_DOUBLE, ORDRE, pagesVues, sectionDe } from './ordre.js';
import { SECTIONS } from './sections.js';

/** L'intercalaire d'une section : son nom, ses couleurs, sa place et la page qu'il ouvre. */
export function ongletDe(section, t) {
  const { fond, texte, lettre } = SECTIONS[section];
  const debut = DEBUT_SECTION[section];
  return {
    label: t.onglets[section],
    lettre,
    couleur: fond,
    encre: texte,
    rang: section,
    aide: `${t.onglets[section]} — ${t.pages[debut]}`,
    debut,
  };
}

/** Les feuillets du classeur : deux faces en double page, une seule page chacun sinon. */
export function construireFeuillets(mode, contenu, t) {
  const face = (id) => ({ contenu: contenu[id], carton: CARTONS.has(id) });
  if (mode === 'simple') return ORDRE.map((id) => ({ cle: id, recto: face(id), verso: null }));
  return FEUILLETS_DOUBLE.map((f) => ({
    cle: f.cle,
    planche: !!f.planche,
    recto: face(f.recto),
    verso: face(f.verso),
    onglet: f.section !== undefined ? ongletDe(f.section, t) : null,
  }));
}

const folioDe = (id) => (id.startsWith('p') ? id.slice(1) : '');

/** Le menu déroulant : une entrée par double page, ou par page en page simple. */
export function entreesDuMenu(mode, t) {
  return Array.from({ length: dernierEtat(mode) + 1 }, (_, etat) => {
    const pages = pagesVues(etat, mode);
    // En double page, la section d'une entrée est celle de la page de gauche.
    const section = mode === 'double' && pages.length < 2 ? -1 : sectionDe(pages[0]);
    return {
      etat,
      label: pages.map((id) => t.pages[id]).join(' · '),
      folio: mode === 'simple' ? folioDe(pages[0]) : pages.length === 2 ? pages.map(folioDe).join('–') : '',
      couleur: section >= 0 ? SECTIONS[section].fond : null,
    };
  });
}
