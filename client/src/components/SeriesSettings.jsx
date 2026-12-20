import { useEffect, useState } from 'react';
import { ArrowDown, Info, Layers, Lock, Package, Palette, Pencil } from 'lucide-react';
import { MAX_LEVELS, count, levelName, levelStats } from '../api.js';
import { useBinderLimits, useCollectionMutations } from '../hooks.js';
import { Button, Field, Input, Modal, Select, cx, useToast } from './ui.jsx';
import { CoverEditor } from './BinderBook.jsx';

const BOOSTER_MAX = 50;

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
  const m = useCollectionMutations();

  const [alias, setAlias] = useState('');
  const [name, setName] = useState('');
  const [runs, setRuns] = useState(1);
  const limits = useBinderLimits();
  // Une série suivie prend un classeur par fois : ce qu'elle occupe déjà, plus ce qui reste libre.
  const maxRuns = series?.tracked && limits.data
    ? Math.min(MAX_LEVELS, Math.max(1, (series.runs ?? 1) + limits.data.remaining))
    : MAX_LEVELS;
  const [labels, setLabels] = useState({});
  // Une couverture par classeur ; celle du n° 1 porte aussi la couleur de la série (`theme`).
  const [covers, setCovers] = useState({});
  const [coverLevel, setCoverLevel] = useState(1);
  const [booster, setBooster] = useState({ size: BOOSTER_MAX, countRepeats: false });
  const [accueil, setAccueil] = useState(0);

  useEffect(() => {
    if (!open || !series) return;
    setAlias(series.alias ?? '');
    setName(series.name ?? '');
    setRuns(Math.max(1, series.runs ?? 1));
    const src = series.runLabels ?? {};
    setLabels(Object.fromEntries(Object.entries(src).map(([k, v]) => [String(k), v])));
    const c = Object.fromEntries(Object.entries(series.covers ?? {}).map(([k, v]) => [String(k), { ...v }]));
    c['1'] = { ...(c['1'] ?? {}), theme: series.theme ?? null };
    setCovers(c);
    setCoverLevel(1);
    setBooster({ size: series.booster?.size ?? BOOSTER_MAX, countRepeats: !!series.booster?.countRepeats });
    setAccueil(series.accueil ?? 0);
  }, [open, series]);

  if (!series) return null;

  const held = series.stats?.maxCopies ?? 1;
  const rows = Array.from({ length: Math.max(runs, 1) }, (_, i) => i + 1);
  const shownLevel = Math.min(coverLevel, Math.max(runs, 1));

  // La série telle qu'elle sera enregistrée : les aperçus suivent chaque réglage en cours.
  const { theme: firstTheme = null, ...firstCover } = covers['1'] ?? {};
  const live = {
    ...series,
    alias: alias || null,
    name: series.custom ? name || series.name : series.name,
    runLabels: labels,
    theme: firstTheme,
    covers: { ...covers, 1: firstCover },
  };

  const boosterChanged = series.custom
    && (booster.size !== (series.booster?.size ?? BOOSTER_MAX) || booster.countRepeats !== !!series.booster?.countRepeats);

  const save = async () => {
    try {
      await saveNow();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Un classeur d'accueil au-delà du nombre de fois retombe sur le dernier.
  const accueilFinal = accueil ? Math.min(accueil, runs) : 0;
  const accueilChanged = series.tracked && accueilFinal !== (series.accueil ?? 0);

  const saveNow = async () => {
    await m.updateSeries.mutateAsync({
      seriesId: series._id,
      alias,
      runs,
      runLabels: labels,
      theme: firstTheme,
      covers: { ...covers, 1: firstCover },
      ...(boosterChanged ? { booster } : {}),
      ...(accueilChanged ? { accueil: accueilFinal || null } : {}),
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

        {/* ------------------------------------------ couvertures des classeurs */}
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
            <Palette className="size-3.5" /> {runs > 1 ? 'Couverture de chaque classeur' : 'Couverture du classeur'}
          </h4>
          {runs > 1 && (
            <div role="tablist" aria-label="Classeur à habiller" className="mb-3 flex gap-1 overflow-x-auto hide-scrollbar">
              {rows.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="tab"
                  aria-selected={shownLevel === n}
                  onClick={() => setCoverLevel(n)}
                  className={cx(
                    'tabular inline-flex min-h-9 shrink-0 items-center rounded-lg px-3 text-[0.78rem] font-medium transition-colors',
                    shownLevel === n ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]',
                  )}
                >
                  Classeur {n}
                </button>
              ))}
            </div>
          )}
          <CoverEditor
            key={shownLevel}
            series={live}
            level={shownLevel}
            value={covers[String(shownLevel)] ?? {}}
            onChange={(v) => setCovers((prev) => ({ ...prev, [String(shownLevel)]: v }))}
            stats={{
              owned: levelStats(series, shownLevel).owned,
              total: series.totalCards ?? 0,
              runs,
              ...(runs > 1 ? { level: shownLevel } : {}),
              valueEur: levelStats(series, shownLevel).valueEur,
            }}
          />
          <p className="mt-2 text-[0.74rem] text-faint">
            {runs > 1
              ? 'Chaque fois que vous faites la série a son classeur : dans « Mes séries » dépliée, et dans la vue classeur de ce niveau.'
              : 'La couverture de ce classeur dans « Mes séries » et dans la vue classeur.'}
          </p>
        </section>

        {/* ------------------------------------------------------- booster */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/60 px-3.5 py-3">
          <h4 className="flex items-center gap-1.5 text-[0.78rem] font-semibold uppercase tracking-wide text-faint">
            <Package className="size-3.5" /> Booster
          </h4>
          {series.custom ? (
            <div className="mt-2 space-y-2">
              <Field label="Cartes par lot d'ajout, au plus" hint="Ce qu'un booster ouvert contient : la fenêtre d'ajout s'y arrête.">
                <Select value={String(booster.size)} onChange={(e) => setBooster((b) => ({ ...b, size: Number(e.target.value) }))}>
                  {Array.from({ length: BOOSTER_MAX }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </Field>
              <label className="flex items-start gap-2 text-[0.8rem]">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                  checked={booster.countRepeats}
                  onChange={(e) => setBooster((b) => ({ ...b, countRepeats: e.target.checked }))}
                />
                <span>
                  Une carte répétée compte à chaque fois
                  <span className="block text-[0.72rem] text-muted">
                    Décoché : deux exemplaires de la même carte ne comptent qu'une fois.
                  </span>
                </span>
              </label>
            </div>
          ) : (
            <p className="mt-1 text-[0.8rem] text-[var(--text-2)]">
              {series.booster?.size ?? BOOSTER_MAX} {series.booster?.countRepeats ? 'exemplaires' : 'cartes différentes'} au plus par lot d'ajout.
              <span className="block text-[0.72rem] text-muted">
                Réglé par l'administration pour toute la série
                {series.booster?.countRepeats ? '' : ' : une carte répétée ne compte qu\'une fois'}.
              </span>
            </p>
          )}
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
              <option key={n} value={n} disabled={n > maxRuns && n > (series.runs ?? 1)}>
                {n} fois{n === held ? ' — ce que vous détenez' : ''}{n > maxRuns && n > (series.runs ?? 1) ? ' — limite de classeurs' : ''}
              </option>
            ))}
          </Select>
          {limits.data && series.tracked && (
            <p className="mt-1.5 text-[0.75rem] text-faint">
              Chaque fois est un classeur de « Mes séries » : {limits.data.used} sur {limits.data.max} occupés.
              {maxRuns < MAX_LEVELS && ` Cette série peut aller jusqu'à ${maxRuns} fois.`}
            </p>
          )}
        </Field>

        {series.tracked && (
          <Field
            label="Classeur de l'accueil, sur le téléphone"
            hint="L'application mobile s'ouvre sur lui, et il s'y change aussi d'une étoile. Un seul par collection : le choisir ici le retire d'une autre série."
          >
            <Select value={String(accueil)} onChange={(e) => setAccueil(Number(e.target.value))}>
              <option value="0">Aucun — la dernière série ouverte</option>
              {rows.map((n) => (
                <option key={n} value={n}>
                  {labels[n] || (runs > 1 ? `Classeur ${n}` : 'Ce classeur')}
                </option>
              ))}
            </Select>
          </Field>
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
