import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, History, KeyRound, Laptop, LogOut, Shield, Smartphone, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dateLong } from '../../../shared/format/dates.js';
import { Badge } from '../../../shared/ui/Badge.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { Field } from '../../../shared/ui/Field.jsx';
import { Input } from '../../../shared/ui/Input.jsx';
import { useToast } from '../../../shared/ui/ToastProvider.jsx';
import { CategoryChooser } from '../../categories/components/CategoryChooser.jsx';
import { useAuth } from '../AuthProvider.jsx';
import { authApi } from '../authApi.js';
import { AccountSection } from '../components/AccountSection.jsx';
import { DeleteAccount } from '../components/DeleteAccount.jsx';

/** Mon compte : profil, collections suivies, mot de passe, appareils connectés, suppression. */
export function Account() {
  const { user, update, logout } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState({ displayName: user.displayName ?? '', email: user.email ?? '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(null);
  const sessions = useQuery({ queryKey: ['auth', 'sessions'], queryFn: () => authApi.sessions() });

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy('profile');
    try {
      await update(profile);
      toast.success('Profil enregistré');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setBusy('password');
    try {
      const res = await authApi.password(pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success(res.revokedSessions
        ? `Mot de passe changé, ${res.revokedSessions} autre(s) appareil(s) déconnecté(s)`
        : 'Mot de passe changé');
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (id) => {
    try {
      await authApi.revokeSession(id);
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.6rem] font-semibold tracking-tight">Mon compte</h1>
          <p className="text-[0.86rem] text-muted">
            Connecté en tant que <strong className="text-[var(--text-1)]">{user.username}</strong>
            {' '}<Badge tone={user.role === 'user' ? 'neutral' : 'violet'}>{user.roleLabel}</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={logout}><LogOut className="size-4" /> Se déconnecter</Button>
        </div>
      </header>

      <AccountSection icon={UserRound} title="Profil" subtitle="Votre nom affiché accompagne vos actions">
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom affiché" id="acc-name">
            <Input id="acc-name" value={profile.displayName} onChange={(e) => setProfile((p) => ({ ...p, displayName: e.target.value }))} />
          </Field>
          <Field label="E-mail" id="acc-email" hint="Facultatif">
            <Input id="acc-email" type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />
          </Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={busy === 'profile'}>Enregistrer</Button>
          </div>
        </form>
      </AccountSection>

      <AccountSection icon={Shield} title="Mes collections" subtitle="Les catégories que vous suivez ; ajoutez-en à tout moment">
        <CategoryChooser compact submitLabel="Enregistrer" onDone={() => toast.success('Collections enregistrées')} />
      </AccountSection>

      <AccountSection icon={History} title="Historique" subtitle="Vos ajouts et ce qui est sorti de la collection, annulables">
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to="/historique" variant="secondary">
            <History className="size-4" /> Lots d'ajout
          </Button>
          <Button as={Link} to="/echanges" variant="secondary">
            <ArrowLeftRight className="size-4" /> Échanges, dons, ventes, pertes
          </Button>
        </div>
      </AccountSection>

      <AccountSection icon={KeyRound} title="Mot de passe" subtitle="Les autres appareils seront déconnectés">
        <form onSubmit={savePassword} className="grid gap-4 sm:grid-cols-2">
          <Field label="Mot de passe actuel" id="pw-cur">
            <Input id="pw-cur" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} />
          </Field>
          <Field label="Nouveau mot de passe" id="pw-new" hint="8 caractères au moins">
            <Input id="pw-new" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} />
          </Field>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={busy === 'password'} disabled={!pw.currentPassword || !pw.newPassword}>
              Changer le mot de passe
            </Button>
          </div>
        </form>
      </AccountSection>

      <AccountSection icon={Laptop} title="Appareils connectés" subtitle="Coupez une session que vous ne reconnaissez pas">
        <ul className="divide-y divide-[var(--line)]">
          {(sessions.data?.data ?? []).map((s) => (
            <li key={s._id} className="flex items-center gap-3 py-3">
              {s.client === 'mobile' ? <Smartphone className="size-5 text-[var(--text-3)]" /> : <Laptop className="size-5 text-[var(--text-3)]" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.86rem] font-medium">
                  {s.client === 'mobile' ? 'Application mobile' : 'Navigateur'}
                  {s.current && <Badge tone="mint" className="ml-2">Cet appareil</Badge>}
                </p>
                <p className="truncate text-[0.74rem] text-faint">
                  {s.userAgent || 'Appareil inconnu'} · dernière activité {dateLong(s.lastSeenAt)}
                </p>
              </div>
              {!s.current && (
                <Button size="sm" variant="ghost" onClick={() => revoke(s._id)}>Déconnecter</Button>
              )}
            </li>
          ))}
        </ul>
      </AccountSection>

      <AccountSection icon={Trash2} title="Supprimer mon compte" subtitle="Définitif, sur tous vos appareils">
        <DeleteAccount username={user.username} />
      </AccountSection>
    </div>
  );
}
