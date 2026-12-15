import { useEffect, useState } from 'react';
import { ArrowDown, Info, Layers, Lock, Palette, Pencil } from 'lucide-react';
import { MAX_LEVELS, count, levelName, levelStats } from '../api.js';
import { useCollectionMutations } from '../hooks.js';
import { Button, Field, Input, Modal, Select, useToast } from './ui.jsx';
import { BinderBook, ThemePicker } from './BinderBook.jsx';
import { themeByKey } from '../binderThemes.js';

/**
 * Réglages d'une série : surnom, nombre de fois qu'on la fait, et nom donné à
 * chacune de ces fois.
 *
 * Le nom officiel de la série n'est pas touché ici : il vient de l'import,
 * reste affiché partout et n'est modifiable que sur une série personnelle.
 */
export function SeriesSettings({ open, onClose, series }) {
  const toast = useToast();
  const m = useCollectionMutations();

  const [alias, setAlias] = useState('');
  const [name, setName] = useState('');
  const [runs, setRuns] = useState(1);
  const [labels, setLabels] = useState({});
  const [theme, setTheme] = useState(null);

  useEffect(() => {
    if (!open || !series) return;
    setAlias(series.alias ?? '');
    setName(series.name ?? '');
    setRuns(Math.max(1, series.runs ?? 1));
    const src = series.runLabels ?? {};
    setLabels(Object.fromEntries(Object.entries(src).map(([k, v]) => [String(k), v])));
    setTheme(series.theme ?? null);
  }, [open, series]);

  if (!series) return null;

  const held = series.stats?.maxCopies ?? 1;
  const rows = Array.from({ length: Math.max(runs, 1) }, (_, i) => i + 1);

  const save = async () => {
    await m.updateSeries.mutateAsync({
      seriesId: series._id,
      alias,
      runs,
      runLabels: labels,
      theme,
      ...(series.custom && name.trim() && name.trim() !== series.name ? { name: name.trim() } : {}),
    });
    toast.success('Réglages enregistrés');
    onClose?.();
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
          <Button variant="primary" onClick={save} loading={m.updateSeries.isPending}>
            Enregistrer
          </Button>
        </div>
      )}
    >
      <div className="space-y-5">
        {/* -------------------------------------------------- nom officiel */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[0.7rem] uppercase tracking-wide text-faint">
            <Lock className="size-3.5" /> Nom officiel
          </div>
          {series.custom ? (
            <>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5"
                placeholder="Nom de votre série"
              />
              <p className="mt-1.5 text-[0.74rem] text-muted">
                Série personnelle : c'est vous qui l'avez créée, son nom vous appartient.
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 font-display text-[1.05rem] font-semibold">{series.name}</p>
              <p className="mt-1 text-[0.74rem] text-muted">
                Défini par la série importée. Toujours affiché, jamais modifiable — c'est la
                référence qui permet de retrouver vos cartes.
              </p>
            </>
          )}
        </div>

        {/* ------------------------------------------- couleur du catalogue */}
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
            <Palette className="size-3.5" /> Couleur du catalogue
          </h4>
          <div className="flex items-start gap-3.5">
            <div className="w-24 shrink-0 sm:w-28">
              <BinderBook
                series={{ ...series, alias: alias || null, name: series.custom ? name || series.name : series.name }}
                theme={theme ? themeByKey(theme) : undefined}
                compact
              />
            </div>
            <div className="min-w-0 flex-1">
              <ThemePicker value={theme} onChange={setTheme} series={series} />
            </div>
          </div>
          <p className="mt-2 text-[0.74rem] text-faint">
            La couverture de ce classeur dans « Mes séries » et dans la vue classeur.
          </p>
        </section>

        {/* -------------------------------------------------------- surnom */}
        <Field
          label="Surnom de la série"
          hint="Votre nom à vous, affiché à côté du nom officiel. Laissez vide pour n'afficher que le nom officiel."
        >
          <Input
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="ex. Mon classeur du salon"
            maxLength={80}
          />
        </Field>

        {/* -------------------------------------------- nombre de fois */}
        <Field
          label="Combien de fois je fais cette série"
          hint={`Vous avez de quoi la faire ${held} fois d'après vos exemplaires.`}
        >
          <Select value={String(runs)} onChange={(e) => setRuns(Number(e.target.value))}>
            {Array.from({ length: MAX_LEVELS }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} fois{n === held ? ' — ce que vous détenez' : ''}
              </option>
            ))}
          </Select>
        </Field>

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

        {/* ------------------------------------------- noms de chaque fois */}
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
            <Layers className="size-3.5" /> Nom de chaque fois
          </h4>
          <div className="space-y-2">
            {rows.map((n) => {
              const s = levelStats(series, n);
              return (
                <div key={n} className="flex items-center gap-2">
                  <span className="tabular w-24 shrink-0 text-[0.78rem] text-muted">
                    {levelName(n)}
                    <span className="block text-[0.68rem] text-faint">
                      {count(s.owned)} cartes
                    </span>
                  </span>
                  <Input
                    value={labels[n] ?? ''}
                    onChange={(e) => setLabels((prev) => ({ ...prev, [n]: e.target.value }))}
                    placeholder={n === 1 ? 'ex. Ma collection' : `ex. Classeur ${n}`}
                    maxLength={80}
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[0.74rem] text-faint">
            <Pencil className="mt-0.5 size-3" />
            Un nom par classeur. Celui de la 1ʳᵉ fois remplace le surnom quand il est rempli.
          </p>
        </section>

        <p className="flex items-center justify-center gap-1.5 text-[0.72rem] text-faint">
          <ArrowDown className="size-3" /> Les noms n'affectent aucun calcul : ils ne servent qu'à l'affichage.
        </p>
      </div>
    </Modal>
  );
}
