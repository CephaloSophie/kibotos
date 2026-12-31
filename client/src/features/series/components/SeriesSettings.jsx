import { useEffect, useState } from 'react';
import { ArrowDown, Info } from 'lucide-react';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { previewOf, settingsDraft, settingsPatch } from '../domain/settingsDraft.js';
import { useSeriesMutations } from '../seriesMutations.js';
import { BinderCovers } from './settings/BinderCovers.jsx';
import { BoosterSetting } from './settings/BoosterSetting.jsx';
import { HomeBinderSetting } from './settings/HomeBinderSetting.jsx';
import { LevelNames } from './settings/LevelNames.jsx';
import { OfficialName } from './settings/OfficialName.jsx';
import { RunsSetting } from './settings/RunsSetting.jsx';

/**
 * Réglages d'une série : surnom, nombre de fois qu'on la fait, nom et
 * couverture de chacun de ces classeurs, et — sur une série personnelle — son
 * booster.
 *
 * Le nom officiel de la série n'est pas touché ici : il vient de l'import,
 * reste affiché partout et n'est modifiable que sur une série personnelle.
 */
export function SeriesSettings({ open, onClose, series }) {
  const toast = useToast();
  const { updateSeries } = useSeriesMutations();
  const [draft, setDraft] = useState(null);
  const change = (values) => setDraft((current) => ({ ...current, ...values }));

  useEffect(() => {
    if (open && series) setDraft(settingsDraft(series));
  }, [open, series]);

  if (!series || !draft) return null;

  const save = async () => {
    try {
      await updateSeries.mutateAsync({ seriesId: series._id, ...settingsPatch(series, draft) });
      toast.success('Réglages enregistrés');
      onClose?.();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Réglages de la série"
      subtitle={series.name}
      footer={(
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={save} loading={updateSeries.isPending}>
            Enregistrer
          </Button>
        </div>
      )}
    >
      <div className="space-y-5">
        <OfficialName series={series} value={draft.name} onChange={(name) => change({ name })} />
        <BinderCovers
          draft={previewOf(series, draft)}
          series={series}
          covers={draft.covers}
          runs={draft.runs}
          onChange={(level, cover) => change({ covers: { ...draft.covers, [String(level)]: cover } })}
        />
        <BoosterSetting series={series} value={draft.booster} onChange={(booster) => change({ booster })} />

        <Field
          label="Surnom de la série"
          hint="Votre nom à vous, affiché à côté du nom officiel. Laissez vide pour n'afficher que le nom officiel."
        >
          <Input
            value={draft.alias}
            onChange={(e) => change({ alias: e.target.value })}
            placeholder="ex. Mon classeur du salon"
            maxLength={80}
          />
        </Field>

        <RunsSetting series={series} value={draft.runs} onChange={(runs) => change({ runs })} />
        {series.tracked && (
          <HomeBinderSetting
            runs={draft.runs}
            labels={draft.labels}
            value={draft.accueil}
            onChange={(accueil) => change({ accueil })}
          />
        )}

        <div className="flex gap-2.5 rounded-2xl border border-aqua-500/30 bg-aqua-500/[0.07] px-3.5 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-aqua" />
          <div className="space-y-1 text-[0.78rem] text-[var(--text-2)]">
            <p className="font-semibold text-aqua">Les exemplaires se rangent dans l'ordre</p>
            <p>
              Le premier exemplaire d'une carte garnit la série n° 1, le deuxième la n° 2, et
              ainsi de suite. Rien à affecter à la main : ajoutez vos cartes comme d'habitude,
              les niveaux se remplissent par priorité.
            </p>
          </div>
        </div>

        <LevelNames series={series} runs={draft.runs} labels={draft.labels} onChange={(labels) => change({ labels })} />

        <p className="flex items-center justify-center gap-1.5 text-[0.72rem] text-faint">
          <ArrowDown className="size-3" /> Les noms n'affectent aucun calcul : ils ne servent qu'à l'affichage.
        </p>
      </div>
    </Modal>
  );
}
