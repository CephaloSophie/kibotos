import { Link } from 'react-router-dom';
import {
  CalendarClock, Copy, Crown, Gem, Layers, Sparkles, Star, Tag as TagIcon, TrendingUp,
} from 'lucide-react';
import { AreaTrend, BarRows, SplitBar } from './charts.jsx';
import { CardVisual } from './CardTile.jsx';
import { Badge, EmptyState, ProgressRing, Spinner, cx } from './ui.jsx';
import { count, dateShort, money, moneyShort } from '../api.js';
import { useBoard } from '../hooks.js';

/**
 * Tableau de bord d'un périmètre : toute la collection, une série, une liste
 * de favoris.
 *
 * Le même composant sert les trois, pour que les mêmes mesures soient dites de
 * la même façon partout. Deux mesures de doublons y figurent côte à côte, et
 * c'est voulu : « cartes en double » compte les cartes concernées, « en trop »
 * compte les exemplaires au-delà du premier — une carte détenue 3 fois en
 * donne 2, ce sont ceux dont on peut se séparer.
 */
export function Board({ scope = {}, onOpenCard, className, showHeadline = true, showFigures = true }) {
  const { data, isLoading } = useBoard(scope);

  if (isLoading && !data) return <Spinner className="mx-auto my-12" />;
  if (!data) return null;

  const { counts, value, highlights, distribution, timeline, favorites, series, levels } = data;
  const hasCatalog = counts.missing !== null && counts.missing !== undefined;

  return (
    <div className={cx('space-y-5', className)}>
      {showHeadline ? <Headline data={data} hasCatalog={hasCatalog} /> : null}

      {/* Deux colonnes dès le téléphone : quatre chiffres empilés pleine largeur
          repoussaient tout le reste du tableau de bord sous la ligne de flottaison.
          Sur la page d'une série, l'en-tête dit déjà ces totaux : on ne les redit pas. */}
      <section className={cx('grid grid-cols-2 gap-3 xl:grid-cols-4', !showFigures && 'hidden')}>
        <Figure label="Cartes différentes" value={count(counts.owned)}
          hint={hasCatalog ? `sur ${count(counts.catalog)} au catalogue` : 'dans ce périmètre'} icon={Layers} />
        <Figure label="Exemplaires au total" value={count(counts.copies)}
          hint="doublons compris" icon={Copy} />
        <Figure label="Cartes en double" value={count(counts.duplicatedCards)}
          hint={`${count(counts.extraCopies)} exemplaires en trop`} icon={Copy} tone="amber" />
        <Figure label="Valeur possédée" value={moneyShort(value.ownedEur)}
          hint={value.catalogEur ? `catalogue ${moneyShort(value.catalogEur)}` : `moyenne ${money(value.averageEur)}`}
          icon={Sparkles} tone="volt" />
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        <div className="card p-4 lg:col-span-3">
          <Title icon={Crown}>Pièces maîtresses</Title>
          <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Highlight
              label="La plus chère" card={highlights.valuable?.[0]} onOpen={onOpenCard}
              note={(c) => money(c.priceEur)}
            />
            <Highlight
              label="La plus répétée" card={highlights.duplicated?.[0]} onOpen={onOpenCard}
              note={(c) => `${c.quantity} exemplaires · ${c.quantity - 1} en trop`}
            />
            <Highlight
              label="La plus rare" card={highlights.rarest?.card} onOpen={onOpenCard}
              note={() => (highlights.rarest
                ? `${highlights.rarest.rarity} — ${highlights.rarest.catalogCount} au catalogue`
                : null)}
            />
            <Highlight
              label="La dernière arrivée" card={highlights.latest?.[0]} onOpen={onOpenCard}
              note={(c) => dateShort(c.lastAcquiredAt)}
            />
          </div>

          {highlights.missingTop ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
              <div className="w-12 shrink-0 opacity-70">
                <CardVisual card={highlights.missingTop} />
              </div>
              <div className="min-w-0 text-[0.82rem]">
                <div className="text-faint">La plus chère qui vous manque</div>
                <div className="truncate font-semibold">{highlights.missingTop.name}</div>
                <div className="text-accent">{highlights.missingTop.number} · {money(highlights.missingTop.priceEur)}</div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="card space-y-4 p-4 lg:col-span-2">
          <div>
            <Title icon={Copy}>Combien d'exemplaires</Title>
            <p className="mt-1 text-[0.76rem] text-faint">
              Une carte détenue 3 fois, ce sont 2 exemplaires en trop.
            </p>
            <BarRows
              className="mt-2"
              shade="scale"
              rows={(distribution.quantities ?? []).map((q) => ({
                key: q.quantity,
                label: q.quantity === 1 ? 'En un exemplaire' : `Détenues ${q.quantity} fois`,
                value: q.cards,
                sub: q.quantity > 1 ? `· ${q.copies - q.cards} en trop` : '',
              }))}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <Title icon={Gem}>Par rareté</Title>
          <BarRows
            className="mt-3"
            rows={(distribution.rarities ?? []).map((r) => ({
              key: r.rarity,
              label: r.rarity,
              value: r.cards,
              sub: r.copies > r.cards ? `· ${r.copies} ex.` : '',
            }))}
          />
        </div>

        <div className="card p-4">
          <Title icon={TrendingUp}>Acquisitions dans le temps</Title>
          {(timeline?.length ?? 0) > 1 ? (
            <AreaTrend
              className="mt-3"
              unit=" ex."
              points={timeline.map((m) => ({ label: formatMonth(m.month), value: m.copies }))}
            />
          ) : (
            <p className="mt-3 text-[0.84rem] text-muted">
              {timeline?.length === 1
                ? `${count(timeline[0].copies)} exemplaires, tous obtenus en ${formatMonth(timeline[0].month)}. La courbe apparaîtra dès qu'un deuxième mois sera renseigné.`
                : 'Aucune date d\'obtention enregistrée pour l\'instant.'}
            </p>
          )}
        </div>
      </section>

      {levels?.length > 1 ? (
        <section className="card p-4">
          <Title icon={Layers}>Chaque fois que vous faites la série</Title>
          <BarRows
            className="mt-3"
            shade="scale"
            rows={levels.map((l) => ({
              key: l.level,
              label: l.level === 1 ? '1ʳᵉ fois' : `${l.level}ᵉ fois`,
              value: l.owned,
              total: counts.catalog,
              sub: `· ${l.completion}%`,
            }))}
          />
        </section>
      ) : null}

      {favorites?.length ? (
        <section className="card p-4">
          <Title icon={Star}>Listes de favoris</Title>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {favorites.map((f) => (
              <Link
                key={f._id}
                to={`/favoris?favorite=${f._id}`}
                className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3 transition-colors hover:border-[var(--line-strong)]"
              >
                <div className="w-11 shrink-0">
                  {f.top ? <CardVisual card={f.top} trueColor /> : (
                    <div className="grid aspect-[63/88] place-items-center rounded-lg border border-dashed border-[var(--line)]">
                      <Star className="size-4 text-faint" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[0.86rem] font-semibold">
                    {f.emoji ? `${f.emoji} ` : ''}{f.name}
                  </div>
                  <div className="tabular text-[0.76rem] text-faint">
                    {count(f.cards)} cartes · {count(f.copies)} ex. · {moneyShort(f.valueEur)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {data.tags?.length ? (
        <section className="card p-4">
          <Title icon={TagIcon}>Étiquettes</Title>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.tags.map((t) => (
              <Link key={t.tag} to={`/collection?tag=${encodeURIComponent(t.tag)}`}>
                <Badge tone="neutral" title={`${t.copies} exemplaires`}>
                  {t.tag} <span className="tabular opacity-70">{t.cards}</span>
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {series?.length ? (
        <section className="card p-4">
          <Title icon={Layers}>Séries suivies</Title>
          <BarRows
            className="mt-3"
            unit=""
            rows={series.map((s) => ({
              key: s._id,
              label: s.name,
              value: s.owned,
              total: s.totalCards,
              sub: `· ${s.completion}%`,
            }))}
          />
        </section>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------ morceaux */

function Headline({ data, hasCatalog }) {
  const { counts, value, scope } = data;
  return (
    <section className="card flex flex-wrap items-center gap-5 p-5">
      {hasCatalog ? (
        <ProgressRing value={counts.completion ?? 0} size={96} stroke={9}>
          <div className="text-center">
            <div className="tabular text-lg font-bold leading-none">{counts.completion ?? 0}%</div>
            <div className="text-[0.6rem] uppercase tracking-wide text-faint">complétée</div>
          </div>
        </ProgressRing>
      ) : null}

      <div className="min-w-[14rem] flex-1">
        <div className="text-[0.72rem] uppercase tracking-wide text-faint">
          {scope.subtitle ?? 'Toutes séries confondues'}
        </div>
        <h2 className="font-display text-xl font-semibold leading-tight sm:text-2xl">{scope.name}</h2>
        {hasCatalog ? (
          <SplitBar className="mt-3 max-w-md" owned={counts.owned} missing={counts.missing} />
        ) : (
          <p className="mt-2 text-[0.84rem] text-muted">
            {count(counts.owned)} cartes différentes · {count(counts.copies)} exemplaires
          </p>
        )}
      </div>

      <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-2 text-[0.82rem] sm:grid-cols-2">
        <Pair label="En un exemplaire" value={count(counts.singles)} />
        <Pair label="Exemplaires en trop" value={count(counts.extraCopies)} />
        {hasCatalog ? <Pair label="Manquantes" value={count(counts.missing)} tone="rose" /> : null}
        <Pair label="Valeur des doubles" value={moneyShort(value.extraEur)} />
      </dl>
    </section>
  );
}

const Pair = ({ label, value, tone }) => (
  <div>
    <dt className="text-[0.72rem] text-faint">{label}</dt>
    <dd className={cx('tabular font-semibold', tone === 'rose' && 'text-rose')}>{value}</dd>
  </div>
);

const Title = ({ icon: Icon, children }) => (
  <h3 className="flex items-center gap-2 text-[0.82rem] font-semibold uppercase tracking-wide text-muted">
    <Icon className="size-4" /> {children}
  </h3>
);

function Figure({ label, value, hint, icon: Icon, tone }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.74rem] uppercase tracking-wide text-faint">{label}</span>
        {Icon ? <Icon className={cx('size-4', tone === 'volt' ? 'text-accent' : 'text-faint')} /> : null}
      </div>
      <div className={cx('tabular mt-1.5 font-display text-2xl font-bold leading-none',
        tone === 'volt' && 'text-accent')}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-[0.74rem] text-faint">{hint}</div> : null}
    </div>
  );
}

function Highlight({ label, card, note, onOpen }) {
  if (!card) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--line)] p-3 text-[0.76rem] text-faint">
        {label} — rien à montrer
      </div>
    );
  }
  const Tag = onOpen ? 'button' : 'div';
  return (
    <Tag
      {...(onOpen ? { type: 'button', onClick: () => onOpen(card) } : {})}
      className="group rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-2.5 text-left transition-colors hover:border-[var(--line-strong)]"
    >
      <div className="text-[0.7rem] uppercase tracking-wide text-faint">{label}</div>
      <div className="mt-2 overflow-hidden rounded-lg">
        <CardVisual card={card} trueColor />
      </div>
      <div className="mt-2 truncate text-[0.82rem] font-semibold">{card.name}</div>
      <div className="truncate text-[0.74rem] text-accent">{note?.(card) ?? card.number}</div>
    </Tag>
  );
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
function formatMonth(iso) {
  const [y, m] = String(iso).split('-');
  const i = Number(m) - 1;
  return `${MONTHS[i] ?? m} ${String(y).slice(2)}`;
}

export default Board;
