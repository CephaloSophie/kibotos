/**
 * Le vocabulaire du catalogue des rubriques (`navigation.catalog.json`).
 *
 *   rubrique (section) ─┬─ entrée (item : une page)
 *                       │    └─ sous-entrées (children : onglet, vue filtrée, action « créer »)
 *                       └─ …
 */

export type NavKind = 'page' | 'tab' | 'view' | 'action';

/** Sous-entrée : un onglet, une vue filtrée ou une action, atteignable par un lien. */
export interface NavChild {
  id: string;
  label: string;
  path: string;
  /** Paramètres de requête (vue filtrée, onglet) ; valeur vide = paramètre présent mais vide. */
  query?: Record<string, string>;
  kind?: Exclude<NavKind, 'page'>;
  /** Libellé court (≤ 16) : sous sa page, puces, boutons « Créer » (« Offre »). */
  shortLabel?: string;
  /** Raccourci « g x » (G puis la lettre). */
  shortcut?: string;
  description?: string;
  tags?: string[];
  icon?: string;
}

/** Entrée du menu : une page. */
export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: string;
  description?: string;
  tags?: string[];
  /** Vrai : actif seulement sur ce chemin exact (pas sur ses sous-chemins). */
  exact?: boolean;
  /** Autres débuts de chemin qui appartiennent à cette entrée (ex. `/categories` pour le catalogue). */
  aliases?: string[];
  /** `false` : présent dans la recherche et l'Accueil, absent du menu latéral. */
  menu?: boolean;
  /** Libellé court (≤ 16). */
  shortLabel?: string;
  /** Raccourci « g x » (G puis la lettre). */
  shortcut?: string;
  children?: NavChild[];
  /** Droit exigé pour voir cette page ; absent : toute l'équipe. */
  permission?: string;
}

export interface NavSection {
  id: string;
  label: string;
  icon: string;
  /** Couleur d'accent (Accueil, puces) : hexadécimal ou `var(--…)`. */
  color?: string;
  /** Libellé court (≤ 14) : pastilles de recherche, volet du rail, fil étroit. */
  shortLabel?: string;
  description?: string;
  items: NavItem[];
}

export interface NavCatalog {
  version: number;
  /** Raccourcis par défaut de l'Accueil (identifiants d'entrées ou de sous-entrées). */
  quickActions: string[];
  sections: NavSection[];
}

/** Ligne à plat : ce que la recherche, les récents et les raccourcis manipulent. */
export interface NavEntry {
  id: string;
  label: string;
  path: string;
  query: Record<string, string> | null;
  kind: NavKind;
  icon: string;
  description: string;
  tags: string[];
  sectionId: string;
  sectionLabel: string;
  sectionColor: string;
  /** Entrée parente (pour une sous-entrée), sinon `null`. */
  parentId: string | null;
  parentLabel: string | null;
  /** Visible dans le menu latéral. */
  inMenu: boolean;
  /** Libellé court (repli : `label`). */
  shortLabel: string;
  sectionShortLabel: string;
  sectionIcon: string;
  /** Raccourci normalisé « g x », sinon `null`. */
  shortcut: string | null;
  /** Pour une page : ses actions « créer » ; vide sinon. */
  actionIds: string[];
}
