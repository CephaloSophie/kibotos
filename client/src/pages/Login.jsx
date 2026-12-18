import { useEffect, useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Button, Field, Input, cx } from '../components/ui.jsx';
import { VERSION } from '../version.js';

/** Écran d'accueil hors session : connexion, et inscription si elle est ouverte. */
export default function Login() {
  const { login, register, expired } = useAuth();
  const [mode, setMode] = useState('login');
  const [signupOpen, setSignupOpen] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', displayName: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.auth.config().then((c) => {
      setSignupOpen(!!c.signupOpen);
      setNeedsSetup(!!c.needsSetup);
    }).catch(() => {});
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') await login({ username: form.username, password: form.password });
      else await register(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm anim-rise">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-2xl grad-volt font-display text-2xl font-bold text-[var(--tpl-primary-fg,#070a14)] shadow-[var(--tpl-primary-shadow)]">
            K
          </span>
          <h1 className="mt-4 font-display text-[1.6rem] font-semibold tracking-tight">Kibôtos</h1>
          <p className="mt-1 text-[0.86rem] text-muted">Le coffre de vos collections de cartes</p>
          <p className="mt-1 text-[0.72rem] tabular-nums text-faint">Version {VERSION}</p>
        </div>

        {needsSetup && (
          <p className="mb-4 rounded-2xl border border-[var(--line-strong,var(--line))] bg-[var(--surface-2)] px-4 py-3 text-[0.82rem] text-muted">
            Aucun compte n'existe encore. Créez le super administrateur sur le serveur :{' '}
            <code className="text-[var(--text-1)]">npm run setup:admin -- --username &lt;identifiant&gt;</code>
          </p>
        )}

        <div className="surface rounded-3xl border border-[var(--line)] p-5 sm:p-6">
          {signupOpen && (
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-2)] p-1" role="tablist">
              {[
                { key: 'login', label: 'Connexion' },
                { key: 'register', label: 'Créer un compte' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={mode === t.key}
                  onClick={() => { setMode(t.key); setError(null); }}
                  className={cx(
                    'min-h-10 rounded-xl text-[0.84rem] font-medium transition-colors',
                    mode === t.key
                      ? 'bg-[var(--surface-1)] text-[var(--text-1)] shadow-sm'
                      : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {expired && mode === 'login' && (
            <p className="mb-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[0.8rem] text-muted">
              Votre session a expiré : reconnectez-vous.
            </p>
          )}

          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Identifiant" id="username">
              <Input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={form.username}
                onChange={set('username')}
                required
                autoFocus
              />
            </Field>
            {mode === 'register' && (
              <Field label="Nom affiché" id="displayName" hint="Facultatif : c'est ce que les autres verront.">
                <Input id="displayName" autoComplete="nickname" value={form.displayName} onChange={set('displayName')} />
              </Field>
            )}
            <Field
              label="Mot de passe"
              id="password"
              hint={mode === 'register' ? '8 caractères au moins.' : undefined}
            >
              <Input
                id="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={set('password')}
                required
              />
            </Field>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[0.82rem] text-rose">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
              {mode === 'login'
                ? <><LogIn className="size-5" /> Se connecter</>
                : <><UserPlus className="size-5" /> Créer mon compte</>}
            </Button>
          </form>
        </div>

        {!signupOpen && (
          <p className="mt-4 text-center text-[0.78rem] text-faint">
            Pas encore de compte ? Demandez-en un à l'administrateur.
          </p>
        )}
      </div>
    </div>
  );
}
