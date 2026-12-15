import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, BookOpen, Boxes, ClipboardCheck, Info, Layers, Library,
  ListChecks, Search, ShieldCheck, Sparkles, TriangleAlert,
} from 'lucide-react';
import {
  Badge, Button, Chip, EmptyState, Field, Input, Pagination, ProgressBar,
  Select, SkeletonGrid, Stat,
} from '../components/ui.jsx';
import { CardGrid } from '../components/CardGrid.jsx';
import { CardDetail } from '../components/CardDetail.jsx';
import InventorySession from '../components/InventorySession.jsx';
import { count, money } from '../api.js';
import {
  useFavorites, useInventoryCards, useInventoryIssues, useInventoryOverview,
  useInventorySeries, useQueryState, useTags, useTrackedSeries,
} from '../hooks.js';

/**
 * Espace inventaire.
 *
 * Le but n'est pas d'afficher des chiffres de plus : c'est de **confronter**
 * l'application aux vraies cartes. D'où quatre entrées — la synthèse, le détail
 * par série, les cartes filtrables, et le pointage, qui est le seul endroit où
 * l'on déclare ce qu'on a réellement en main.
 */

const TABS = [
  { key: 'synthese', label: 'Synthèse', icon: Boxes },
  { key: 'series', label: 'Par série', icon: Library },
  { key: 'cartes', label: 'Cartes', icon: Layers },
  { key: 'pointage', label: 'Pointage', icon: ClipboardCheck },
  { key: 'soucis', label: 'Anomalies', icon: TriangleAlert },
];

export default function Inventory() {
  const [query, setQuery] = useQueryState({ onglet: 'synthese' });
  const tab = TABS.some((t) => t.key === query.onglet) ? query.onglet : 'synthese';
  const { data: issues } = useInventoryIssues();
  const alerts = issues?.totals?.erreurs ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Inventaire</h1>
          <p className="mt-1 text-sm text-slate-400">
            Vérifier que l'application dit bien ce que contiennent vos classeurs et vos boîtes.
          </p>
        </div>
        <Link to="/echanges">
          <Button variant="ghost"><ListChecks className="size-4" /> Échanges et cessions</Button>
        </Link>
      </header>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => (
          <Chip
            key={t.key}
            active={tab === t.key}
            onClick={() => setQuery({ onglet: t.key, page: undefined })}
            count={t.key === 'soucis' && alerts ? alerts : undefined}
            tone={t.key === 'soucis' && alerts ? 'danger' : undefined}
          >
            <t.icon className="size-3.5" /> {t.label}
          </Chip>
        ))}
      </div>

      {tab === 'synthese' ? <Synthese /> : null}
      {tab === 'series' ? <ParSerie query={query} setQuery={setQuery} /> : null}
      {tab === 'cartes' ? <Cartes query={query} setQuery={setQuery} /> : null}
      {tab === 'pointage' ? <InventorySession /> : null}
      {tab === 'soucis' ? <Soucis /> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- synthèse */

function Synthese() {
  const { data, isLoading } = useInventoryOverview();
  if (isLoading || !data) return <SkeletonGrid n={8} />;

  const { cards, binder, extras, series, value, movements } = data;
  const fill = binder.capacity ? Math.round((binder.copies / binder.capacity) * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Exemplaires au total" value={count(cards.copies)} icon={Boxes}
          sub={`${count(cards.owned)} cartes différentes`} tone="volt" />
        <Stat label="Rangés en classeur" value={count(binder.copies)} icon={BookOpen}
          sub={`sur ${count(binder.capacity)} emplacements`} />
        <Stat label="Supplémentaires hors classeur" value={count(extras.copies)} icon={Layers}
          sub={`valeur ${money(extras.valueEur)}`} tone="amber" />
        <Stat label="Valeur de la collection" value={money(value.ownedEur)} icon={Sparkles}
          sub={`catalogue ${money(value.catalogEur)}`} />
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Remplissage des classeurs
          </h2>
          <span className="text-sm text-slate-400">
            {count(binder.copies)} / {count(binder.capacity)} · {fill}%
          </span>
        </div>
        <ProgressBar value={fill} />
        <p className="mt-3 text-xs text-slate-500">
          Un emplacement par carte du catalogue et par fois que vous faites la série.
          Il en reste {count(binder.missing)} à garnir.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="En un seul exemplaire" value={count(cards.singles)} />
        <Stat label="Cartes en double ou plus" value={count(cards.duplicatedCards)} />
        <Stat label="Exemplaires en double" value={count(cards.duplicatedCopies)} />
        <Stat label="Cartes manquantes" value={count(cards.missing)} tone="danger" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Séries</h2>
          <dl className="space-y-2 text-sm">
            <Line label="Séries au catalogue" value={count(series.total)} />
            <Line label="Dont suivies" value={count(series.tracked)} />
            <Line label="Dont au moins une carte possédée" value={count(series.owned)} />
            <Line label="Dont aucune carte possédée" value={count(series.empty)} />
            <Line label="Dont complètes" value={count(series.complete)} />
            <Line label="Séries connues / personnelles"
              value={`${count(series.known)} / ${count(series.custom)}`} />
          </dl>
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
            Cartes sorties de la collection
          </h2>
          <dl className="space-y-2 text-sm">
            <Line label="Échangées" value={count(movements.trade)} />
            <Line label="Données" value={count(movements.gift)} />
            <Line label="Vendues" value={count(movements.sale)} />
            <Line label="Perdues" value={count(movements.loss)} />
          </dl>
          <Link to="/echanges" className="mt-4 inline-block text-sm text-amber-300 hover:underline">
            Voir le détail des mouvements →
          </Link>
        </div>
      </section>

      <p className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4 text-xs text-slate-500">
        Deux égalités doivent tenir partout : <strong className="text-slate-300">exemplaires = uniques +
        exemplaires en double</strong> et <strong className="text-slate-300">exemplaires = rangés en
        classeur + supplémentaires</strong>. Si elles se rompent, l'onglet Anomalies le signale.
      </p>
    </div>
  );
}

const Line = ({ label, value }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-[var(--line)] pb-1.5">
    <dt className="text-slate-400">{label}</dt>
    <dd className="font-semibold text-slate-100">{value}</dd>
  </div>
);

/* --------------------------------------------------------------- par série */

function ParSerie({ query, setQuery }) {
  const params = useMemo(() => ({
    q: query.q || undefined,
    owned: query.possedee || undefined,
    known: query.connue || undefined,
    tracked: query.suivie || undefined,
    sort: query.tri || undefined,
    page: query.page || 1,
    limit: 25,
  }), [query]);

  const { data, isLoading } = useInventorySeries(params);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <Input
            className="pl-9"
            placeholder="Nom, code ou numéro de série…"
            value={query.q ?? ''}
            onChange={(e) => setQuery({ q: e.target.value || undefined, page: undefined })}
          />
        </div>
        <Select
          className="w-auto"
          value={query.tri ?? ''}
          onChange={(e) => setQuery({ tri: e.target.value || undefined, page: undefined })}
        >
          <option value="">Suivies d'abord</option>
          <option value="name">Nom</option>
          <option value="owned">Exemplaires</option>
          <option value="completion">Progression</option>
          <option value="missing">Manquantes</option>
          <option value="value">Valeur</option>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip active={query.possedee === 'true'}
          onClick={() => setQuery({ possedee: query.possedee === 'true' ? undefined : 'true', page: undefined })}>
          Possédée
        </Chip>
        <Chip active={query.possedee === 'false'}
          onClick={() => setQuery({ possedee: query.possedee === 'false' ? undefined : 'false', page: undefined })}>
          Aucune carte
        </Chip>
        <Chip active={query.connue === 'true'}
          onClick={() => setQuery({ connue: query.connue === 'true' ? undefined : 'true', page: undefined })}>
          Série connue
        </Chip>
        <Chip active={query.connue === 'false'}
          onClick={() => setQuery({ connue: query.connue === 'false' ? undefined : 'false', page: undefined })}>
          Série personnelle
        </Chip>
        <Chip active={query.suivie === 'true'}
          onClick={() => setQuery({ suivie: query.suivie === 'true' ? undefined : 'true', page: undefined })}>
          Suivie
        </Chip>
      </div>

      {isLoading && !data ? <SkeletonGrid n={6} /> : null}

      {data?.data?.length ? (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--line)]">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-[var(--surface-2)] text-left text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">Série</th>
                  <th className="px-3 py-3 text-right">Catalogue</th>
                  <th className="px-3 py-3 text-right">Différentes</th>
                  <th className="px-3 py-3 text-right">Exemplaires</th>
                  <th className="px-3 py-3 text-right">En classeur</th>
                  <th className="px-3 py-3 text-right">Supplémentaires</th>
                  <th className="px-3 py-3 text-right">Manquantes</th>
                  <th className="px-3 py-3 text-right">Valeur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {data.data.map((s) => (
                  <tr key={s._id} className="hover:bg-[var(--surface-2)]">
                    <td className="px-4 py-3">
                      <Link to={`/series/${s._id}`} className="font-semibold text-slate-100 hover:text-amber-300">
                        {s.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">{s.setNumber}</Badge>
                        {s.runs > 1 ? <Badge tone="volt">×{s.runs}</Badge> : null}
                        {!s.known ? <Badge tone="amber">personnelle</Badge> : null}
                        {s.tracked ? <Badge tone="success">suivie</Badge> : null}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right text-slate-400">{count(s.totalCards)}</td>
                    <td className="px-3 py-3 text-right">{count(s.owned)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{count(s.copies)}</td>
                    <td className="px-3 py-3 text-right">
                      {count(s.binderCopies)}
                      <span className="text-slate-500"> / {count(s.binderCapacity)}</span>
                    </td>
                    <td className="px-3 py-3 text-right text-amber-300">{count(s.extras)}</td>
                    <td className="px-3 py-3 text-right text-rose-300">{count(s.missing)}</td>
                    <td className="px-3 py-3 text-right">{money(s.valueEur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onPage={(p) => setQuery({ page: p })} />
        </>
      ) : null}

      {!isLoading && !data?.data?.length ? (
        <EmptyState icon={Library} title="Aucune série ne correspond">
          Modifiez les filtres pour élargir la recherche.
        </EmptyState>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ cartes */

const SCOPES = [
  { key: 'all', label: 'Tout' },
  { key: 'binder', label: 'En classeur' },
  { key: 'extras', label: 'Supplémentaires' },
  { key: 'singles', label: 'En un exemplaire' },
  { key: 'duplicated', label: 'En double ou plus' },
];

function Cartes({ query, setQuery }) {
  const [detail, setDetail] = useState(null);
  const { data: seriesData } = useTrackedSeries();
  const { data: favoritesData } = useFavorites();
  const { data: tagsData } = useTags();
  const series = seriesData?.data ?? [];
  const favorites = favoritesData?.data ?? [];
  const tags = tagsData?.data ?? [];

  const scope = SCOPES.some((s) => s.key === query.portee) ? query.portee : 'all';
  const params = useMemo(() => ({
    scope,
    seriesId: query.serie || undefined,
    favorite: query.favori || undefined,
    tag: query.tag || undefined,
    q: query.q || undefined,
    sort: query.tri || undefined,
    page: query.page || 1,
    limit: 48,
  }), [scope, query]);

  const { data, isLoading } = useInventoryCards(params);
  const totals = data?.totals;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {SCOPES.map((s) => (
          <Chip key={s.key} active={scope === s.key}
            onClick={() => setQuery({ portee: s.key === 'all' ? undefined : s.key, page: undefined })}>
            {s.label}
          </Chip>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Série">
          <Select value={query.serie ?? ''} onChange={(e) => setQuery({ serie: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les séries</option>
            {series.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label="Liste de favoris">
          <Select value={query.favori ?? ''} onChange={(e) => setQuery({ favori: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les cartes</option>
            {favorites.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
          </Select>
        </Field>
        <Field label="Étiquette">
          <Select value={query.tag ?? ''} onChange={(e) => setQuery({ tag: e.target.value || undefined, page: undefined })}>
            <option value="">Toutes les étiquettes</option>
            {tags.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}{t.count ? ` (${t.count})` : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tri">
          <Select value={query.tri ?? ''} onChange={(e) => setQuery({ tri: e.target.value || undefined, page: undefined })}>
            <option value="">Par série et numéro</option>
            <option value="extras">Supplémentaires d'abord</option>
            <option value="quantity">Exemplaires</option>
            <option value="price">Valeur</option>
            <option value="name">Nom</option>
          </Select>
        </Field>
      </div>

      {totals ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Cartes différentes" value={count(totals.cards)} icon={Layers} />
          <Stat label="Exemplaires" value={count(totals.copies)} icon={Boxes} />
          <Stat
            label={scope === 'extras' ? 'Dont supplémentaires' : 'Dont en classeur'}
            value={count(scope === 'extras' ? totals.extras : totals.binder)}
            icon={scope === 'extras' ? Layers : BookOpen}
            tone={scope === 'extras' ? 'amber' : 'neutral'}
          />
          <Stat label="Valeur de la sélection" value={money(totals.scopeValueEur)} icon={Sparkles} />
        </div>
      ) : null}

      {isLoading && !data ? <SkeletonGrid /> : null}

      {data?.data?.length ? (
        <>
          <CardGrid
            cards={data.data}
            meta={data.meta}
            onOpen={(c) => setDetail(c._id)}
            onPage={(p) => setQuery({ page: p })}
          />
        </>
      ) : null}

      {!isLoading && !data?.data?.length ? (
        <EmptyState icon={Boxes} title="Rien dans cette sélection">
          Aucune carte ne correspond à cette portée et à ces filtres.
        </EmptyState>
      ) : null}

      <CardDetail cardId={detail} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}

/* --------------------------------------------------------------- anomalies */

const SEVERITY = {
  erreur: { tone: 'danger', icon: AlertTriangle, label: 'À corriger' },
  attention: { tone: 'amber', icon: TriangleAlert, label: 'À regarder' },
  info: { tone: 'neutral', icon: Info, label: 'Pour information' },
};

function Soucis() {
  const { data, isLoading } = useInventoryIssues();
  if (isLoading || !data) return <SkeletonGrid n={4} />;

  if (!data.issues.length) {
    return (
      <EmptyState icon={ShieldCheck} title="Aucune anomalie">
        L'application et vos compteurs sont cohérents. Un pointage reste le seul moyen
        de vérifier les vraies cartes.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="À corriger" value={count(data.totals.erreurs)} tone="danger" icon={AlertTriangle} />
        <Stat label="À regarder" value={count(data.totals.attentions)} tone="amber" icon={TriangleAlert} />
        <Stat label="Pour information" value={count(data.totals.infos)} icon={Info} />
      </div>

      {data.issues.map((issue) => {
        const sev = SEVERITY[issue.severity] ?? SEVERITY.info;
        return (
          <section key={issue.kind} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-1)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <sev.icon className={`mt-0.5 size-5 ${issue.severity === 'erreur' ? 'text-rose-400' : issue.severity === 'attention' ? 'text-amber-400' : 'text-slate-400'}`} />
                <div>
                  <h3 className="font-semibold text-slate-100">{issue.label}</h3>
                  <p className="mt-1 text-sm text-slate-400">{issue.detail}</p>
                </div>
              </div>
              <Badge tone={sev.tone}>{count(issue.count)}</Badge>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {issue.cards.slice(0, 24).map((c, i) => (
                <li key={`${c.cardId ?? c.name}-${i}`}
                  className="rounded-lg border border-[var(--line)] px-2 py-1 text-xs text-slate-300">
                  <span className="text-slate-500">{c.number}</span> {c.name}
                  {c.expected !== undefined ? (
                    <span className="ml-1 text-amber-300">compté {c.quantity} · attendu {c.expected}</span>
                  ) : null}
                </li>
              ))}
              {issue.count > 24 ? (
                <li className="px-2 py-1 text-xs text-slate-500">et {count(issue.count - 24)} de plus…</li>
              ) : null}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
