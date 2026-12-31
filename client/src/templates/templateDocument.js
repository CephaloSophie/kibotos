import { DEFAULT_TEMPLATE_ID } from './index.js';

export const STORAGE_KEY = 'template';

export function readStoredId() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_TEMPLATE_ID;
  } catch {
    return DEFAULT_TEMPLATE_ID;               // stockage refusé (navigation privée)
  }
}

export function applyToDocument(template, env) {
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
export function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const value = getComputedStyle(document.documentElement).getPropertyValue('--tpl-theme-color').trim();
  if (value && meta.getAttribute('content') !== value) meta.setAttribute('content', value);
}
