import { BookOpen, Download, Pencil, Plus, Scan, Trash2 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Switch } from '../../../shared/ui/Switch.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { bindersApi } from '../../binders/bindersApi.js';
import { seriesApi } from '../seriesApi.js';
import { useSeriesMutations } from '../seriesMutations.js';

/** Ce qu'on fait d'une série : la suivre, y vérifier ou y ajouter une carte, la régler, l'emporter. */
export function SeriesActions({ series, onCheck, onAdd, onNewCard, onSettings }) {
  const toast = useToast();
  const { trackSeries, deleteSeries } = useSeriesMutations();

  const track = (tracked) => trackSeries.mutateAsync({ seriesId: series._id, tracked })
    .then(() => toast.success(tracked ? 'Série suivie' : 'Série retirée du suivi'), (err) => toast.error(err.message));

  const remove = async () => {
    if (!window.confirm(`Supprimer « ${series.name} », ses ${series.totalCards} cartes et votre suivi ?`)) return;
    await deleteSeries.mutateAsync({ seriesId: series._id });
    toast.info('Série supprimée');
    window.location.href = '/mes-series';
  };

  return (
    <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
      <label className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
        <span className="text-[0.8rem] font-medium">Suivie</span>
        <Switch checked={!!series.tracked} onChange={track} label="Suivre cette série" />
      </label>

      <Button variant="secondary" onClick={onCheck}>
        <Scan className="size-4" /> Vérifier
      </Button>

      <Button variant="primary" onClick={onAdd}>
        <Plus className="size-4" /> Ajouter
      </Button>

      {series.custom && (
        <Button variant="secondary" onClick={onNewCard}>
          <Plus className="size-4" /> Carte libre
        </Button>
      )}

      <Button variant="ghost" size="icon" title="Réglages : surnom, nombre de fois, couvertures des classeurs" onClick={onSettings}>
        <Pencil className="size-4" />
      </Button>

      <Button
        variant="ghost" size="icon"
        title="Exporter mon classeur : réglages et cartes possédées, pour le recharger ailleurs"
        as="a" href={bindersApi.exportUrl(series._id, series.custom)} download
      >
        <BookOpen className="size-4" />
      </Button>

      <Button
        variant="ghost" size="icon" title="Exporter la série au format d'import"
        as="a" href={seriesApi.exportUrl(series._id)} download
      >
        <Download className="size-4" />
      </Button>

      {/* Seule une série privée se supprime, et seulement par son propriétaire. */}
      {series.isOwner && (
        <Button
          variant="ghost" size="icon" title="Supprimer la série et ses cartes"
          className="hover:text-rose" onClick={remove}
        >
          <Trash2 className="size-4" />
        </Button>
      )}
    </div>
  );
}
