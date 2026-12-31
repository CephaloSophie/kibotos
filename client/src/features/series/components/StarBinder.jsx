import { Heart } from 'lucide-react';
import { cx } from '../../../shared/ui/cx.js';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { levelName } from '../domain/levels.js';
import { useSeriesMutations } from '../seriesMutations.js';

/** Le cœur d'un classeur : un favori par classeur, partagé avec le téléphone. */
export function StarBinder({ series, level }) {
  const toast = useToast();
  const { updateSeries } = useSeriesMutations();
  const levels = series.starred ?? [];
  const on = levels.includes(level);

  const toggle = async () => {
    try {
      await updateSeries.mutateAsync({ seriesId: series._id, starred: on ? levels.filter((n) => n !== level) : [...levels, level] });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={updateSeries.isPending}
      aria-pressed={on}
      aria-label={`${on ? 'Retirer des favoris' : 'Mettre en favori'} : ${series.name}${level > 1 ? `, ${levelName(level)}` : ''}`}
      title={on ? 'Retirer des favoris' : 'Mettre en favori'}
      className={cx(
        'absolute right-1.5 top-9 z-10 grid size-10 place-items-center rounded-full transition-opacity',
        // Au repos, seuls les favoris montrent leur cœur ; au doigt, il reste toujours visible.
        on ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100',
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-ink-950/65 text-white backdrop-blur-sm">
        <Heart className="size-4" fill={on ? 'currentColor' : 'none'} />
      </span>
    </button>
  );
}
