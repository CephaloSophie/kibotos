import { ChevronLeft, ChevronRight, Hand, NotebookTabs } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { BinderSettings } from './BinderSettings.jsx';
import { PageMap } from './PageMap.jsx';

/**
 * Les réglages du classeur, dans une feuille : ses pages restent dégagées. Choisir
 * une page la referme. Sur grand écran, la barre porte déjà le rangement et la
 * carte des pages est sous le classeur.
 */
export function BinderSettingsSheet({ open, onClose, wide, settings, pageMap, onSeek, onPhysical, onArrange }) {
  const closing = (action) => (...args) => { onClose(); action(...args); };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Réglages du classeur"
      subtitle={settings.canDouble ? undefined : 'Sur cet écran, une page à la fois'}
      size="md"
    >
      {/* Une grille et non une colonne flex : les « flex-1 basis-* » du
          panneau de bureau y deviendraient des hauteurs. */}
      <div className="grid gap-4">
        <div className={cx('grid grid-cols-2 gap-2', wide && 'hidden')}>
          <Button variant="secondary" onClick={onPhysical}><NotebookTabs className="size-4" /> Mon classeur</Button>
          <Button variant="secondary" onClick={closing(onArrange)}><Hand className="size-4" /> Ranger</Button>
        </div>
        <BinderSettings {...settings} onGo={closing(settings.onGo)} onFind={closing(settings.onFind)} />

        {!wide && <PageMap {...pageMap} onGo={closing(pageMap.onGo)} />}

        {/* Sauter directement à une page qui a encore un trou. */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={closing(() => onSeek('missing', 'prev'))}>
            <ChevronLeft className="size-4" /> Manquante
          </Button>
          <Button variant="secondary" onClick={closing(() => onSeek('missing', 'next'))}>
            Manquante <ChevronRight className="size-4" />
          </Button>
          <Button variant="secondary" className="col-span-2" onClick={closing(() => onSeek('owned', 'next'))}>
            Page suivante où j’ai une carte <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
