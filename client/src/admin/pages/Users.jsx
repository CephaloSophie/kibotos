import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Search, UserPlus } from 'lucide-react';
import { count, dateShort } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { useDebounced } from '../../hooks.js';
import {
  Badge, Button, Chip, Field, Input, Modal, Pagination, Select, Spinner, Switch, useToast,
} from '../../components/ui.jsx';
import { adminApi } from '../adminApi.js';
import { PageHeader } from '../common.jsx';

const ROLE_HINTS = {
  user: 'Collectionneur : sa collection, ses séries privées.',
  editor: 'Contributeur : prépare des séries et propose des catégories, qu\'un rôle supérieur valide.',
  admin: 'Administrateur : valide les séries des contributeurs.',
  superadmin: 'Super administrateur : catégories, prix, publication directe et comptes.',
};

/* Limites proposées pour un compte ; une valeur déjà fixée hors de la liste y est ajoutée. */
const BINDER_STEPS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];

/**
 * Combien de classeurs un compte tient dans « Mes séries » (une série faite trois
 * fois en prend trois). L'inscription est libre ; cette limite borne ce qu'un compte occupe.
 */
function BinderDefaults() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: ['admin', 'settings'], queryFn: adminApi.settings.get });
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const current = settings.data?.maxBinders;
  const shown = value === '' ? (current ?? '') : value;

  const save = async () => {
    setBusy(true);
    try {
      await adminApi.settings.update({ maxBinders: Number(shown) });
      toast.success(`Limite par défaut : ${shown} classeur${Number(shown) > 1 ? 's' : ''} par compte`);
      setValue('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--line)] px-4 py-3" aria-labelledby="classeurs-defaut">
      <div className="min-w-0 flex-1 basis-64">
        <h2 id="classeurs-defaut" className="font-semibold">Classeurs par compte</h2>
        <p className="text-[0.8rem] text-faint">
          Combien de classeurs un compte tient dans « Mes séries » : une série suivie faite trois fois en prend trois.
          Un compte qui dépasse une limite abaissée garde tout ; il ne peut simplement plus en ajouter.
        </p>
      </div>
      <Field label="Par défaut" className="w-36">
        <Input
          type="number" min={1} max={settings.data?.limit ?? 1000} inputMode="numeric"
          value={shown} onChange={(e) => setValue(e.target.value)}
          aria-label="Classeurs par compte, par défaut"
        />
      </Field>
      <Button variant="primary" disabled={busy || value === '' || Number(value) === current} onClick={save}>Enregistrer</Button>
    </section>
  );
}

function BinderLimit({ u, defaultMax, onChange }) {
  const steps = [...new Set([...BINDER_STEPS, ...(u.binders?.custom ? [u.binders.max] : [])])].sort((a, b) => a - b);
  return (
    <div className="w-44" title={`${u.binders?.used ?? 0} classeur(s) occupé(s) dans « Mes séries »`}>
      <Select
        value={u.binders?.custom ? String(u.binders.max) : ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        aria-label={`Limite de classeurs de ${u.displayName}`}
      >
        <option value="">{`Défaut (${defaultMax ?? '…'})`}</option>
        {steps.map((n) => <option key={n} value={n}>{`${n} classeur${n > 1 ? 's' : ''}`}</option>)}
      </Select>
    </div>
  );
}

/** Comptes : réservé au super administrateur. */
export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const debounced = useDebounced(q, 250);
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState(null);
  const roles = useQuery({ queryKey: ['admin', 'roles'], queryFn: adminApi.users.roles, staleTime: Infinity });
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', { q: debounced, role, page }],
    queryFn: () => adminApi.users.list({ q: debounced, role, page }),
    placeholderData: (prev) => prev,
  });

  const update = async (u, body, ok) => {
    try {
      await adminApi.users.update(u._id, body);
      toast.success(ok);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <PageHeader
        title="Comptes"
        subtitle="Tout compte est collectionneur ; le rôle ajoute un niveau d'administration."
        actions={<Button variant="primary" onClick={() => setCreating(true)}><UserPlus className="size-4" /> Créer un compte</Button>}
      />

      <BinderDefaults />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-3)]" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Identifiant, nom, e-mail" className="pl-9" aria-label="Chercher un compte" />
        </div>
        <Chip active={!role} onClick={() => { setRole(''); setPage(1); }}>Tous</Chip>
        {(roles.data?.data ?? []).map((r) => (
          <Chip key={r.key} active={role === r.key} onClick={() => { setRole(r.key); setPage(1); }}>{r.label}</Chip>
        ))}
      </div>

      {isLoading ? <div className="grid place-items-center py-16"><Spinner /></div> : (
        <div className="surface overflow-hidden rounded-2xl border border-[var(--line)]">
          <ul className="divide-y divide-[var(--line)]">
            {(data?.data ?? []).map((u) => {
              const self = u._id === me._id;
              return (
                <li key={u._id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--surface-3)] text-[0.85rem] font-semibold">
                    {(u.displayName ?? u.username).slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold">{u.displayName}</span>
                      <span className="text-[0.78rem] text-faint">@{u.username}</span>
                      {self && <Badge tone="mint">vous</Badge>}
                      {u.status !== 'active' && <Badge tone="rose">désactivé</Badge>}
                    </div>
                    <div className="tabular text-[0.74rem] text-faint">
                      {count(u.cards)} cartes · {count(u.copies)} exemplaires
                      {u.binders && ` · ${u.binders.used} classeur${u.binders.used > 1 ? 's' : ''} sur ${u.binders.max}`}
                      {' · '}inscrit le {dateShort(u.createdAt)}
                      {u.lastLoginAt && ` · dernière connexion ${dateShort(u.lastLoginAt)}`}
                    </div>
                  </div>
                  <div className="w-52">
                    <Select
                      value={u.role}
                      disabled={self}
                      onChange={(e) => update(u, { role: e.target.value }, `${u.displayName} : rôle changé`)}
                      aria-label={`Rôle de ${u.displayName}`}
                      title={ROLE_HINTS[u.role]}
                    >
                      {(roles.data?.data ?? []).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                    </Select>
                  </div>
                  <BinderLimit
                    u={u}
                    defaultMax={data?.meta?.defaultMaxBinders}
                    onChange={(maxBinders) => update(u, { maxBinders }, maxBinders === null
                      ? `${u.displayName} : limite de classeurs par défaut`
                      : `${u.displayName} : ${maxBinders} classeur${maxBinders > 1 ? 's' : ''} au plus`)}
                  />
                  <label className="flex items-center gap-2 text-[0.8rem]" title={self ? 'Vous ne pouvez pas désactiver votre propre compte' : undefined}>
                    <Switch
                      checked={u.status === 'active'}
                      onChange={(on) => !self && update(u, { status: on ? 'active' : 'disabled' }, on ? 'Compte réactivé' : 'Compte désactivé et déconnecté')}
                      label="Actif"
                    />
                    Actif
                  </label>
                  <Button variant="ghost" size="icon" title="Nouveau mot de passe" onClick={() => setResetting(u)}><KeyRound className="size-4" /></Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <Pagination meta={data?.meta} onPage={setPage} className="mt-4" />

      <CreateUserModal open={creating} onClose={() => setCreating(false)} roles={roles.data?.data ?? []} />
      <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />
    </div>
  );
}

function CreateUserModal({ open, onClose, roles }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '', role: 'user' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async () => {
    setBusy(true);
    try {
      await adminApi.users.create({ ...form, email: form.email || undefined });
      toast.success(`Compte « ${form.username} » créé`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setForm({ username: '', displayName: '', email: '', password: '', role: 'user' });
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer un compte"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={create} loading={busy} disabled={!form.username || !form.password}><Plus className="size-4" /> Créer</Button>
        </>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Identifiant" id="nu-user" hint="Minuscules, chiffres, . _ -"><Input id="nu-user" value={form.username} onChange={set('username')} autoCapitalize="none" /></Field>
        <Field label="Nom affiché" id="nu-name"><Input id="nu-name" value={form.displayName} onChange={set('displayName')} /></Field>
        <Field label="E-mail" id="nu-mail" hint="Facultatif"><Input id="nu-mail" type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Mot de passe provisoire" id="nu-pw" hint="8 caractères au moins"><Input id="nu-pw" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field>
        <Field label="Rôle" id="nu-role" hint={ROLE_HINTS[form.role]} className="sm:col-span-2">
          <Select id="nu-role" value={form.role} onChange={set('role')}>
            {roles.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

function ResetPasswordModal({ user, onClose }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    try {
      await adminApi.users.password(user._id, password);
      toast.success(`Mot de passe de ${user.displayName} changé ; ses sessions sont fermées`);
      setPassword('');
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title="Nouveau mot de passe"
      subtitle={user ? `${user.displayName} (@${user.username}) sera déconnecté de tous ses appareils.` : undefined}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={go} loading={busy} disabled={password.length < 8}>Enregistrer</Button>
        </>
      )}
    >
      <Field label="Mot de passe" id="rp-pw" hint="8 caractères au moins ; communiquez-le à la personne par un canal sûr.">
        <Input id="rp-pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
    </Modal>
  );
}
