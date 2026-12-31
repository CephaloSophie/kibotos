import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTemplate } from '../../templates/TemplateProvider.jsx';
import { usePresence } from '../../templates/usePresence.js';
import { Button } from './Button.jsx';
import { cx } from './cx.js';

/**
 * Fenêtre. Sa présentation vient du modèle d'affichage, selon l'appareil :
 * fenêtre centrée, feuille qui monte du bas, ou plein écran.
 *
 * `phone="full"` force le plein écran sur téléphone — pour une saisie longue,
 * où le clavier mange déjà la moitié de la hauteur.
 */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', bodyClass, phone = 'sheet' }) {
  const { profile, device } = useTemplate();
  const { mounted, state } = usePresence(open);

  /*
   * Pendant l'animation de sortie, la fenêtre montre ce qu'elle montrait
   * ouverte : le parent a souvent déjà effacé la donnée affichée (la carte
   * sélectionnée…), et le contenu ne doit pas se rendre sans elle.
   */
  const last = useRef(null);
  if (open) last.current = { title, subtitle, children, footer };
  const view = open ? { title, subtitle, children, footer } : (last.current ?? { title, subtitle, children, footer });

  useEffect(() => {
    if (!open) return undefined;
    // Échap ferme d'abord un éventuel visuel plein écran posé par-dessus.
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[data-zoom-layer]')) return;
      onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const onPhone = device === 'phone' || device === 'phoneLandscape';
  const presentation = phone === 'full' && onPhone ? 'fullscreen' : profile.modal;

  // En plein écran, le navigateur ne montre que l'élément agrandi : la fenêtre s'ouvre dedans.
  return createPortal(
    <div className="tpl-overlay" data-presentation={presentation} data-size={size} data-state={state}>
      <div className="tpl-scrim" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label={view.title} className="tpl-panel">
        {/* Poignée de la feuille : visible seulement en présentation « feuille ». */}
        <button type="button" className="tpl-sheet-handle" onClick={onClose} tabIndex={-1} aria-hidden />

        <header className="flex shrink-0 items-start gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold sm:text-xl">{view.title}</h2>
            {view.subtitle && <p className="mt-0.5 truncate text-[0.82rem] text-muted">{view.subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
            <X className="size-5" />
          </Button>
        </header>

        <div className={cx('min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6', bodyClass)}>
          {view.children}
        </div>

        {view.footer && (
          <footer className="shrink-0 border-t border-[var(--line)] bg-[var(--surface-2)]/60 px-5 py-3.5 sm:px-6">
            {view.footer}
          </footer>
        )}
      </div>
    </div>,
    document.fullscreenElement ?? document.body,
  );
}
