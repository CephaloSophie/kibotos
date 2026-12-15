import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState,
  useSyncExternalStore,
} from 'react';
import { DEFAULT_TEMPLATE_ID, DEVICES, TEMPLATES, getTemplate } from './index.js';

const STORAGE_KEY = 'template';

/*
 * Profils d'appareil — le premier qui s'applique l'emporte (ordre de DEVICES).
 *
 * Les largeurs 640 et 1024 sont celles des préfixes `sm:` et `lg:` de
 * Tailwind, employés partout dans les composants : le profil calculé ici et
 * les classes CSS basculent donc au même pixel.
 *
 * - phoneLandscape : paysage ET hauteur < 500 px. Le plus grand téléphone
 *   couché offre ~430 px de haut (iPhone Pro Max, Galaxy Ultra) ; la plus
 *   petite tablette couchée en offre ~740 (iPad mini). Un téléphone couché
 *   reste donc un téléphone, même à 932 px de large. On exige en plus un
 *   pointeur tactile (ou moins de 700 px de large) : une fenêtre de bureau
 *   écrasée par les outils de développement n'est pas un téléphone.
 * - phone : largeur < 640 px.
 * - tablet : portrait et < 1024 px — ou portrait tactile jusqu'à 1280 px,
 *   pour l'iPad Pro 12,9″ debout (1024 × 1366).
 * - tabletLandscape : paysage et < 1024 px — ou paysage tactile jusqu'à
 *   1280 px (iPad Air couché, 1180 × 820). Une fenêtre de bureau de 900 px y
 *   tombe aussi : c'est voulu, elle a la place d'un rail, pas d'une barre
 *   latérale.
 * - desktop : tout le reste (portable 1280 × 800, iPad Pro 12,9″ couché).
 *
 * Les bornes en .98 évitent le pixel fractionnaire où aucune requête ne
 * s'appliquerait (zoom du navigateur).
 */
export const DEVICE_QUERIES = {
  phoneLandscape: [
    '(orientation: landscape) and (max-height: 499.98px) and (max-width: 1023.98px) and (pointer: coarse)',
    '(orientation: landscape) and (max-height: 499.98px) and (max-width: 699.98px)',
  ].join(', '),
  phone: '(max-width: 639.98px)',
  tablet: [
    '(orientation: portrait) and (max-width: 1023.98px)',
    '(orientation: portrait) and (pointer: coarse) and (max-width: 1279.98px)',
  ].join(', '),
  tabletLandscape: [
    '(orientation: landscape) and (max-width: 1023.98px)',
    '(orientation: landscape) and (pointer: coarse) and (max-width: 1279.98px)',
  ].join(', '),
};

/* ------------------------------------------------------------ environnement */

const canMatch = typeof window !== 'undefined' && typeof window.matchMedia === 'function';

const lists = canMatch
  ? Object.fromEntries(
    [
      ...Object.entries(DEVICE_QUERIES),
      ['portrait', '(orientation: portrait)'],
      ['coarse', '(pointer: coarse)'],
    ].map(([key, query]) => [key, window.matchMedia(query)]),
  )
  : null;

/* useSyncExternalStore compare les instantanés par identité : une chaîne
   stable évite un rendu à chaque évènement qui ne change rien. */
function readSnapshot() {
  if (!lists) return 'desktop|landscape|fine';
  const device = DEVICES.find((d) => d === 'desktop' || lists[d].matches);
  const orientation = lists.portrait.matches ? 'portrait' : 'landscape';
  const pointer = lists.coarse.matches ? 'coarse' : 'fine';
  return `${device}|${orientation}|${pointer}`;
}

function subscribe(onChange) {
  if (!lists) return () => {};
  const all = Object.values(lists);
  for (const l of all) {
    if (l.addEventListener) l.addEventListener('change', onChange);
    else l.addListener(onChange);           // Safari < 14
  }
  return () => {
    for (const l of all) {
      if (l.removeEventListener) l.removeEventListener('change', onChange);
      else l.removeListener(onChange);
    }
  };
}

const parseSnapshot = (snap) => {
  const [device, orientation, pointer] = snap.split('|');
  return { device, orientation, pointer };
};

/** Profil d'appareil courant, mis à jour au redimensionnement et à la rotation. */
export function useDeviceEnvironment() {
  const snap = useSyncExternalStore(subscribe, readSnapshot, () => 'desktop|landscape|fine');
  return useMemo(() => parseSnapshot(snap), [snap]);
}

/* --------------------------------------------------------------- document */

function readStoredId() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_TEMPLATE_ID;
  } catch {
    return DEFAULT_TEMPLATE_ID;               // stockage refusé (navigation privée)
  }
}

function applyToDocument(template, env) {
  const root = document.documentElement;
  const profile = template.devices[env.device];
  const data = {
    template: template.id,
    device: env.device,
    orientation: env.orientation,
    pointer: env.pointer,
    nav: profile.nav,
    modal: profile.modal,
    density: profile.density,
    motionPage: template.motion.page,
    motionModal: template.motion.modal,
    motionLeaf: template.motion.leaf,
  };
  for (const [key, value] of Object.entries(data)) {
    if (root.dataset[key] !== value) root.dataset[key] = value;
  }
}

/* La barre du navigateur mobile prend la couleur de fond du modèle et du
   thème. Lue dans le CSS (--tpl-theme-color) pour rester à un seul endroit. */
function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const value = getComputedStyle(document.documentElement).getPropertyValue('--tpl-theme-color').trim();
  if (value && meta.getAttribute('content') !== value) meta.setAttribute('content', value);
}

/*
 * Posé dès le chargement du module, avant le premier rendu React : sans cela
 * la page s'afficherait une fraction de seconde avec le modèle par défaut
 * puis basculerait.
 */
if (typeof document !== 'undefined') {
  applyToDocument(getTemplate(readStoredId()), parseSnapshot(readSnapshot()));
}

/* ---------------------------------------------------------------- contexte */

const fallbackTemplate = getTemplate(DEFAULT_TEMPLATE_ID);
const FALLBACK = Object.freeze({
  id: fallbackTemplate.id,
  template: fallbackTemplate,
  templates: TEMPLATES,
  setTemplate: () => {},
  device: 'desktop',
  orientation: 'landscape',
  pointer: 'fine',
  profile: fallbackTemplate.devices.desktop,
  motion: fallbackTemplate.motion,
});

const TemplateContext = createContext(null);

export function TemplateProvider({ children }) {
  const [id, setId] = useState(() => getTemplate(readStoredId()).id);
  const env = useDeviceEnvironment();
  const template = getTemplate(id);
  const profile = template.devices[env.device];

  /* Avant peinture : un changement d'appareil (rotation) ne doit jamais
     montrer une image avec l'ancienne navigation. */
  useLayoutEffect(() => {
    applyToDocument(template, env);
    syncThemeColor();
  }, [template, env]);

  /* Le thème (classe dark / light sur <html>) est géré ailleurs : on suit ses
     changements pour la couleur de la barre du navigateur. */
  useEffect(() => {
    const observer = new MutationObserver(syncThemeColor);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  /* Un autre onglet change de modèle : celui-ci suit. */
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setId(getTemplate(e.newValue).id);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setTemplate = useCallback((next) => {
    const chosen = getTemplate(next);
    setId(chosen.id);
    try { localStorage.setItem(STORAGE_KEY, chosen.id); } catch { /* stockage refusé */ }
  }, []);

  const value = useMemo(() => ({
    id: template.id,
    template,
    templates: TEMPLATES,
    setTemplate,
    device: env.device,
    orientation: env.orientation,
    pointer: env.pointer,
    profile,
    motion: template.motion,
  }), [template, setTemplate, env, profile]);

  return <TemplateContext.Provider value={value}>{children}</TemplateContext.Provider>;
}

/**
 * `{ id, template, templates, setTemplate, device, orientation, pointer, profile, motion }`.
 *
 * Hors du provider, renvoie le modèle par défaut en disposition ordinateur
 * plutôt que de casser l'écran.
 */
export function useTemplate() {
  return useContext(TemplateContext) ?? FALLBACK;
}

/* ---------------------------------------------------------------- présence */

function exitDuration() {
  if (typeof window === 'undefined') return 0;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--tpl-exit-duration').trim();
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return raw.endsWith('ms') ? n : raw.endsWith('s') ? n * 1000 : n;
}

/**
 * Garde une fenêtre montée le temps de son animation de sortie.
 *
 * `const { mounted, state } = usePresence(open)` : rendre tant que `mounted`,
 * et poser `data-state={state}` (« open » ou « closing ») sur `.tpl-overlay`.
 * La durée est lue dans --tpl-exit-duration ; nulle si le système demande
 * moins de mouvement.
 */
export function usePresence(open) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    if (!mounted) return undefined;
    const ms = exitDuration();
    if (!ms) {
      setMounted(false);
      return undefined;
    }
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
    // `mounted` est lu, pas suivi : seule l'ouverture déclenche l'effet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return { mounted: open || mounted, state: open ? 'open' : 'closing' };
}
