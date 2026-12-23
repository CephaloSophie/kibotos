import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Crown, Gem, ScanLine } from 'lucide-react';
import { count, counted } from '../../../shared/format/numbers.js';
import { EmptyState } from '../../../shared/ui/EmptyState.jsx';
import { Spinner } from '../../../shared/ui/Spinner.jsx';
import { Stat } from '../../../shared/ui/Stat.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { cx } from '../../../shared/ui/cx.js';
import { Article } from '../components/Article.jsx';
import { Shelf } from '../components/Shelf.jsx';
import { capacity, day, describe, newOperation } from '../domain/offers.js';
import { economyApi } from '../economyApi.js';
import { useEconomy } from '../economyQueries.js';

/** Diamants, VIP et boutique : tout vient du serveur, réglé dans le back-office. */
export function Shop() {
  const { data, isLoading } = useEconomy();
  const queryClient = useQueryClient();
  const toast = useToast();
  // Un achat coupé par le réseau se rejoue avec le même identifiant : il ne compte qu'une fois.
  const pending = useRef({});

  const pay = useMutation({
    mutationFn: ({ key, send }) => {
      pending.current[key] ??= newOperation();
      return send(pending.current[key]);
    },
    onSuccess: (state, { key, title }) => {
      delete pending.current[key];
      queryClient.setQueryData(['economy'], state);
      queryClient.invalidateQueries({ queryKey: ['series', 'binders'] });
      toast.success(`${title} : c'est à vous`);
    },
    onError: (err, { key }) => {
      if (err.status >= 400 && err.status < 500) delete pending.current[key];
      toast.error(err.message);
      queryClient.invalidateQueries({ queryKey: ['economy'] });
    },
  });

  if (isLoading) return <div className="grid min-h-60 place-items-center"><Spinner className="size-6" /></div>;
  if (!data?.enabled) {
    return <EmptyState icon={Gem} title="La boutique n'est pas encore ouverte">Votre collection fonctionne comme d'habitude.</EmptyState>;
  }

  const buy = (key, title, price, send) => {
    if (window.confirm(`Dépenser ${counted(price, 'diamant', 'diamants')} pour « ${title} » ?`)) pay.mutate({ key, title, send });
  };
  const { vip, scans, binders, daily } = data;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-[1.6rem] font-semibold tracking-tight">Boutique</h1>
        <p className="text-[0.86rem] text-muted">Vos diamants, et ce qu'ils permettent d'obtenir.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Diamants" value={count(data.diamonds)} icon={Gem} tone="volt" sub={daily.enabled ? `+${count(daily.amount)} ${daily.claimed ? 'reçus aujourd\'hui' : 'aujourd\'hui'}` : null} />
        <Stat label="VIP" value={vip.active ? day(vip.until) : 'Non'} icon={Crown} sub={vip.active ? 'jusqu\'à cette date' : null} />
        <Stat label="Classeurs" value={`${count(binders.used)} / ${count(binders.max)}`} icon={BookOpen} />
        <Stat label="Scans du jour" value={scans.limit === null ? 'Sans limite' : count(scans.remaining)} icon={ScanLine} sub={scans.limit === null ? null : `restants, sur le téléphone${scans.credits ? `, dont ${count(scans.credits)} en réserve` : ''}`} />
      </div>

      {daily.enabled && (
        <section className="surface rounded-2xl p-4">
          <h2 className="font-semibold">Diamants de connexion</h2>
          <p className="mt-0.5 text-[0.8rem] text-muted">Une fois par jour, en ouvrant Kibôtos. Un jour manqué ramène au premier.</p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {daily.days.map((amount, i) => {
              const done = i < daily.position || (i === daily.position && daily.claimed);
              return (
                <li
                  key={i}
                  aria-current={i === daily.position ? 'step' : undefined}
                  className={cx(
                    'min-w-16 rounded-xl border px-2.5 py-2 text-center text-[0.74rem]',
                    i === daily.position
                      ? 'border-[var(--tpl-selected-border)] bg-[var(--tpl-selected-bg)] text-[var(--tpl-selected-fg)]'
                      : 'border-[var(--line)] text-muted',
                  )}
                >
                  Jour {i + 1}
                  <span className="tabular block text-[0.95rem] font-semibold text-[var(--text-1)]">{count(amount)}</span>
                  {done ? 'reçus' : ' '}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {data.convertible.length > 0 && (
        <Shelf title="Un classeur de plus" hint="Un classeur accueille une série, s'il est assez grand pour elle.">
          {data.convertible.map((m) => (
            <Article
              key={m.id} title={m.name} lines={[capacity(m.capacity), m.description]} price={m.priceDiamonds} balance={data.diamonds} busy={pay.isPending}
              onBuy={() => buy(`b${m.id}`, m.name, m.priceDiamonds, (opId) => economyApi.convert({ modelId: m.id, price: m.priceDiamonds, opId }))}
            />
          ))}
        </Shelf>
      )}

      {data.offers.length > 0 && (
        <Shelf title="Offres">
          {data.offers.map((o) => (
            <Article
              key={o.id} title={o.title} lines={[o.contents.map(describe).join(' + '), o.description, o.endsAt && `Jusqu'au ${day(o.endsAt)}`]}
              price={o.amount} balance={data.diamonds} busy={pay.isPending} soldOut={!o.available} highlight={o.highlight}
              onBuy={() => buy(`o${o.id}`, o.title, o.amount, (opId) => economyApi.buy({ offerId: o.id, price: o.amount, opId }))}
            />
          ))}
        </Shelf>
      )}

      {!data.convertible.length && !data.offers.length && (
        <EmptyState icon={Gem} title="Rien à échanger pour l'instant">Vos diamants restent à vous.</EmptyState>
      )}
    </div>
  );
}
