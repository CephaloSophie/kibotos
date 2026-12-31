import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { parseSnapshot, readSnapshot, useDeviceEnvironment } from './deviceEnvironment.js';
import { DEFAULT_TEMPLATE_ID, getTemplate, TEMPLATES } from './index.js';
import { applyToDocument, readStoredId, STORAGE_KEY, syncThemeColor } from './templateDocument.js';

/*
 * Posé dès le chargement du module, avant le premier rendu React : sans cela
 * la page s'afficherait une fraction de seconde avec le modèle par défaut
 * puis basculerait.
 */
if (typeof document !== 'undefined') {
  applyToDocument(getTemplate(readStoredId()), parseSnapshot(readSnapshot()));
}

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
