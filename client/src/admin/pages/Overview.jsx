import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Boxes, FolderTree, Inbox, Users as UsersIcon } from 'lucide-react';
import { count, dateLong } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { Button, EmptyState, Spinner } from '../../components/ui.jsx';
import { ACTIONS, adminApi } from '../adminApi.js';
import { PageHeader, Panel, Signature } from '../common.jsx';

function Tile({ icon: Icon, label, value, detail, to }) {
  const body = (
    <div className="surface flex h-full items-start gap-3 rounded-2xl border border-[var(--line)] p-4 transition-colors hover:border-[var(--line-strong)]">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface-2)] text-[var(--text-2)]">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <div className="text-[0.74rem] uppercase tracking-wide text-faint">{label}</div>
        <div className="tabular font-display text-[1.6rem] font-semibold leading-tight">{value}</div>
        {detail && <div className="text-[0.76rem] text-muted">{detail}</div>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
}

export default function Overview() {
  const { user, can } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'overview'], queryFn: adminApi.overview });

  if (isLoading || !data) return <div className="grid place-items-center py-20"><Spinner /></div>;

  const s = data.series;
  const totalSeries = Object.values(s).reduce((a, b) => a + b, 0);
  const totalCats = Object.values(data.categories).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Bonjour, ${user.displayName}`}
        subtitle={`${user.roleLabel} · ${data.pendingForMe.length ? `${data.pendingForMe.length} envoi(s) vous attendent` : 'rien ne vous attend'}`}
        actions={<Button as={Link} to="/series" variant="primary"><Boxes className="size-4" /> Préparer une série</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile icon={Inbox} label="À valider par vous" value={count(data.pendingForMe.length)} detail={`${count(data.sentPending)} envoi(s) de vous en attente`} to="/validations" />
        <Tile icon={Boxes} label="Séries du catalogue" value={count(totalSeries)} detail={`${count(s.published ?? 0)} publiées · ${count(s.draft ?? 0)} brouillons · ${count(s.pending ?? 0)} en validation`} to="/series" />
        <Tile icon={FolderTree} label="Catégories" value={count(totalCats)} detail={`${count(data.categories.published ?? 0)} publiées`} to="/categories" />
        <Tile icon={UsersIcon} label="Comptes" value={count(data.accounts)} detail={`${count(data.cards)} cartes au catalogue`} to={can('user.manage') ? '/comptes' : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel
          title="Ce qu'on vous a confié"
          actions={<Button as={Link} to="/validations" variant="ghost" size="sm">Tout voir <ArrowRight className="size-3.5" /></Button>}
        >
          {data.pendingForMe.length ? (
            <ul className="divide-y divide-[var(--line)]">
              {data.pendingForMe.map((r) => (
                <li key={r._id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9rem] font-semibold">{r.type === 'category' ? 'Catégorie' : 'Série'} · {r.label}</p>
                    <Signature by={r.submittedBy} at={r.submittedAt} verb="Envoyée par" />
                  </div>
                  <Button as={Link} to={`/validations?focus=${r._id}`} size="sm">Examiner</Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Inbox} title="Rien à valider">Les envois qu'on vous assigne arrivent ici.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Dernières modifications"
          actions={<Button as={Link} to="/journal" variant="ghost" size="sm">Journal <ArrowRight className="size-3.5" /></Button>}
        >
          <ul className="divide-y divide-[var(--line)]">
            {data.recent.map((e) => (
              <li key={e._id} className="px-4 py-2.5 text-[0.84rem]">
                <strong>{e.actor.displayName}</strong> {ACTIONS[e.action] ?? e.action}{' '}
                <span className="font-medium">{e.target.label}</span>
                <div className="text-[0.72rem] text-faint">{dateLong(e.at)}</div>
              </li>
            ))}
            {!data.recent.length && <li className="px-4 py-6 text-center text-[0.84rem] text-muted">Aucune action pour l'instant.</li>}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
