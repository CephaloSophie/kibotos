import { Layers, Plus } from 'lucide-react';
import { Button } from '../../../../shared/ui/Button.jsx';
import { useToast } from '../../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../../shared/ui/cx.js';
import { useCopyMutations } from '../../copyMutations.js';
import { DetailSection } from './DetailSection.jsx';

/**
 * Les tirages de la carte — ordinaire, reverse, tampon — et combien on en a :
 * c'est ce que comptent le master set et le master ultra set. Un exemplaire
 * dont on n'a rien dit vaut le premier tirage, la carte ordinaire ; on le
 * précise dans la liste des exemplaires.
 */
export function CardPrintings({ card }) {
  const toast = useToast();
  const { increment } = useCopyMutations();
  const versions = card.versions ?? [];
  if (versions.length < 2) return null;

  const held = (version) => (card.copies ?? []).filter((c) => (c.version ?? versions[0]) === version).length;
  const add = async (version) => {
    try {
      await increment.mutateAsync({ cardId: card._id, delta: 1, version });
    } catch (err) { toast.error(err.message); }
  };

  return (
    <DetailSection icon={Layers} title="Tirages">
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {versions.map((version) => {
          const n = held(version);
          return (
            <li
              key={version}
              className={cx(
                'flex items-center gap-2 rounded-xl border py-1 pl-3 pr-1',
                n ? 'border-mint-500/40 bg-mint-500/[0.07]' : 'border-dashed border-[var(--line-strong)]',
              )}
            >
              <span className="min-w-0 flex-1 truncate text-[0.82rem] font-medium" title={version}>{version}</span>
              <span className={cx('tabular text-[0.8rem] font-semibold', n ? 'text-mint' : 'text-faint')}>{n ? `×${n}` : 'à trouver'}</span>
              <Button variant="ghost" size="iconSm" onClick={() => add(version)} title={`Ajouter un exemplaire : ${version}`} className="text-accent">
                <Plus className="size-4" />
              </Button>
            </li>
          );
        })}
      </ul>
    </DetailSection>
  );
}
