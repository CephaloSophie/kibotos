/**
 * Registre des modèles d'affichage.
 *
 * Ajouter un modèle = créer son dossier (tokens.css + config.js), puis
 * l'importer ici deux fois : sa feuille de style et sa configuration.
 */
import './studio/tokens.css';
import './atelier/tokens.css';

import studio from './studio/config.js';
import atelier from './atelier/config.js';

export const DEFAULT_TEMPLATE_ID = 'studio';

/** Profils d'appareil, dans l'ordre où TemplateProvider les essaie. */
export const DEVICES = ['phoneLandscape', 'phone', 'tablet', 'tabletLandscape', 'desktop'];

export const NAV_KINDS = ['sidebar', 'rail', 'tabs'];
export const MODAL_KINDS = ['dialog', 'sheet', 'fullscreen'];
export const DENSITIES = ['compact', 'regular', 'comfortable'];
export const PAGE_MOTIONS = ['rise', 'fade', 'none'];
export const MODAL_MOTIONS = ['pop', 'sheet'];
export const LEAF_MOTIONS = ['turn', 'slide'];

/*
 * Un modèle dupliqué à la main peut oublier un profil ou mal orthographier
 * une valeur : plutôt que de casser l'affichage, on emprunte le profil voisin
 * le plus proche, puis une valeur sûre.
 */
const NEIGHBOURS = {
  phone: ['phoneLandscape', 'tablet', 'tabletLandscape', 'desktop'],
  phoneLandscape: ['phone', 'tablet', 'tabletLandscape', 'desktop'],
  tablet: ['tabletLandscape', 'phone', 'desktop'],
  tabletLandscape: ['tablet', 'desktop', 'phone'],
  desktop: ['tabletLandscape', 'tablet'],
};

const SAFE_PROFILE = { nav: 'sidebar', modal: 'dialog', binderMaxSpread: 2, density: 'comfortable' };
const SAFE_MOTION = { page: 'rise', modal: 'pop', leaf: 'turn' };

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

function normalizeProfile(raw, fallback) {
  const p = raw ?? {};
  return {
    ...p,
    nav: pick(p.nav, NAV_KINDS, fallback.nav),
    modal: pick(p.modal, MODAL_KINDS, fallback.modal),
    binderMaxSpread: p.binderMaxSpread === 1 || p.binderMaxSpread === 2 ? p.binderMaxSpread : fallback.binderMaxSpread,
    density: pick(p.density, DENSITIES, fallback.density),
  };
}

function normalize(config) {
  const given = config.devices ?? {};
  const devices = {};
  for (const device of DEVICES) {
    const near = [device, ...NEIGHBOURS[device]].find((d) => given[d]);
    devices[device] = normalizeProfile(given[near], SAFE_PROFILE);
  }
  const motion = config.motion ?? {};
  return Object.freeze({
    ...config,
    devices: Object.freeze(devices),
    motion: Object.freeze({
      page: pick(motion.page, PAGE_MOTIONS, SAFE_MOTION.page),
      modal: pick(motion.modal, MODAL_MOTIONS, SAFE_MOTION.modal),
      leaf: pick(motion.leaf, LEAF_MOTIONS, SAFE_MOTION.leaf),
    }),
  });
}

export const TEMPLATES = Object.freeze([studio, atelier].map(normalize));

/** Le modèle demandé, ou le modèle par défaut si l'identifiant est inconnu. */
export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id)
    ?? TEMPLATES.find((t) => t.id === DEFAULT_TEMPLATE_ID)
    ?? TEMPLATES[0];
}
