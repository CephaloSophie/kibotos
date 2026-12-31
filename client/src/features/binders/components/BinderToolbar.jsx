import { Hand, Maximize2, NotebookTabs, RotateCwSquare, SlidersHorizontal } from 'lucide-react';
import { count } from '../../../shared/format/numbers.js';
import { Button } from '../../../shared/ui/Button.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { BinderSettings } from './BinderSettings.jsx';
import { SettingsField } from './SettingsField.jsx';

/**
 * Au-dessus du classeur : ses réglages en ligne sur grand écran ; en dessous,
 * où l'on est et des boutons qui ouvrent le reste.
 */
export function BinderToolbar({ wide, hidden, settings, name, pageLabel, onSettings, onBinder, onArrange, arranging, onFullscreen, onRotate }) {
  if (wide) {
    return (
      <div className={cx('surface flex flex-wrap items-end gap-3 rounded-2xl p-3.5', hidden && 'hidden')}>
        <BinderSettings {...settings} />
        <SettingsField label="Ce classeur" className="ml-auto">
          <div className="flex gap-1.5">
            <Button variant="secondary" onClick={onBinder} title="Feuilles, couleur des pages, tirages, place : comme le vrai">
              <NotebookTabs className="size-4" /> Mon classeur
            </Button>
            <Button variant={arranging ? 'primary' : 'secondary'} onClick={onArrange} aria-pressed={arranging} title="Déplacer les cartes à la main">
              <Hand className="size-4" /> Ranger
            </Button>
            <Button variant="secondary" size="iconLg" onClick={onFullscreen} title="Afficher le classeur en plein écran" aria-label="Plein écran">
              <Maximize2 className="size-4" />
            </Button>
          </div>
        </SettingsField>
      </div>
    );
  }
  return (
    <div className={cx('flex items-center gap-2', hidden && 'hidden')}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-[1.02rem] font-semibold leading-tight">{name}</p>
        <p className="tabular truncate text-[0.78rem] text-muted">{pageLabel} sur {count(settings.pages)}</p>
      </div>
      <Button variant="secondary" size="icon" onClick={onSettings} aria-haspopup="dialog" title="Réglages du classeur" aria-label="Réglages du classeur">
        <SlidersHorizontal className="size-4" />
      </Button>
      {onRotate && (
        <Button variant="secondary" size="icon" onClick={onRotate} title="Ouvrir le classeur sur deux pages" aria-label="Deux pages, téléphone couché">
          <RotateCwSquare className="size-4" />
        </Button>
      )}
      <Button variant="secondary" size="icon" onClick={onFullscreen} title="Afficher le classeur en plein écran" aria-label="Plein écran">
        <Maximize2 className="size-4" />
      </Button>
    </div>
  );
}
