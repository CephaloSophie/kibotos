import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { dateShort } from '../../../../shared/format/dates.js';
import { Modal } from '../../../../shared/ui/Modal.jsx';
import { Spinner } from '../../../../shared/ui/Spinner.jsx';
import { CardZoom } from '../../../cards/components/CardZoom.jsx';
import { MovementModal } from '../../../movements/components/MovementModal.jsx';
import { useCardDetail } from '../../collectionQueries.js';
import { CardCopies } from './CardCopies.jsx';
import { CardDetailFooter } from './CardDetailFooter.jsx';
import { CardDetailVisual } from './CardDetailVisual.jsx';
import { CardFavorites } from './CardFavorites.jsx';
import { CardInfo } from './CardInfo.jsx';
import { CardPrintings } from './CardPrintings.jsx';
import { CardTags } from './CardTags.jsx';
import { OwnershipBanner } from './OwnershipBanner.jsx';

/** Fiche complète d'une carte : possession, exemplaires, étiquettes, favoris. */
export function CardDetail({ cardId, open, onClose }) {
  const { data: card, isLoading } = useCardDetail(open ? cardId : null);
  const owned = (card?.quantity ?? 0) > 0;

  const [zoom, setZoom] = useState(false);
  const [ceding, setCeding] = useState(false);
  useEffect(() => { setZoom(false); setCeding(false); }, [cardId]);

  return (
    <>
      <CardZoom card={card} open={open && zoom && !!card} onClose={() => setZoom(false)} />
      <MovementModal open={open && ceding && !!card} card={card} onClose={() => setCeding(false)} />
      <Modal
        open={open}
        onClose={onClose}
        size="lg"
        title={card ? card.name : 'Carte'}
        subtitle={card ? `${card.number} · ${card.seriesName ?? ''}` : undefined}
        footer={card && <CardDetailFooter card={card} owned={owned} onClose={onClose} />}
      >
        {isLoading || !card ? (
          <div className="grid place-items-center py-16"><Spinner /></div>
        ) : (
          <div className="space-y-4">
            <OwnershipBanner card={card} owned={owned} />

            <div className="grid gap-5 sm:grid-cols-[minmax(0,13rem)_1fr]">
              <CardDetailVisual card={card} owned={owned} onZoom={() => setZoom(true)} onCede={() => setCeding(true)} />

              <div className="space-y-5">
                <dl className="grid grid-cols-2 gap-3 text-[0.82rem]">
                  <CardInfo label="Numéro" value={card.number} mono />
                  <CardInfo label="Rareté" value={card.rarity ?? '—'} />
                  <CardInfo label="Illustrateur" value={card.illustrator ?? '—'} />
                  <CardInfo label="Tirages" value={(card.versions ?? []).join(', ') || '—'} />
                  <CardInfo label="Première obtention" value={dateShort(card.firstAcquiredAt)} />
                  <CardInfo label="Dernière obtention" value={dateShort(card.lastAcquiredAt)} />
                </dl>

                <CardPrintings card={card} />
                <CardFavorites card={card} owned={owned} />
                <CardTags key={card._id} card={card} owned={owned} />
                {owned && <CardCopies card={card} />}

                {card.sourceUrl && (
                  <a
                    href={card.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-[0.8rem] text-aqua hover:underline"
                  >
                    <ExternalLink className="size-3.5" /> Fiche d'origine
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
