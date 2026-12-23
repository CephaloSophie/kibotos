/** Ce que la navigation retient dans le navigateur : une clé par sujet. */
export const NAV_KEYS = {
  recent: 'kb.bo.nav.recent',
  favorites: 'kb.bo.nav.pinned',
  folded: 'kb.bo.nav.folded',
  opened: 'kb.bo.nav.opened',
  prefs: 'kb.bo.nav.prefs',
} as const;

type NavKey = (typeof NAV_KEYS)[keyof typeof NAV_KEYS];

/** Navigation privée ou stockage plein ne cassent rien : on lit la valeur par défaut. */
export function readStored(key: NavKey, fallback: unknown): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function store(key: NavKey, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage indisponible : préférence non retenue */ }
}

export const stringList = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);
