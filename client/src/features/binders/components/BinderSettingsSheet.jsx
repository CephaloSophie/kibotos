import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { BinderSettings } from './BinderSettings.jsx';
import { PageMap } from './PageMap.jsx';

/**
 * Téléphone et tablette en portrait : les réglages passent dans une feuille, la
 * page du classeur reste dégagée. Choisir une page la referme.
 */
export function BinderSettingsSheet({ open, onClose, settings, pageMap, onSeek }) {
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
        <BinderSettings {...settings} onGo={closing(settings.onGo)} onFind={closing(settings.onFind)} />

        <PageMap {...pageMap} onGo={closing(pageMap.onGo)} />

        {/* Sauter directement à une page qui a encore un trou. */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={closing(() => onSeek('missing', 'prev'))}>
            <ChevronLeft className="size-4" /> Manquante
          </Button>
          <Button variant="secondary" onClick={closing(() => onSeek('missing', 'next'))}>
            Manquante <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
