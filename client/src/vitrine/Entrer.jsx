import { useEffect, useRef, useState } from 'react';
import { LogIn, LogOut, UserPlus } from 'lucide-react';

/*
 * La page 0, l'intérieur noir mat de la couverture : on y entre dans Kibôtos.
 * Mêmes appels que l'écran de connexion de l'application (/api/auth/…), puis
 * l'application elle-même, à l'adresse demandée avant la connexion.
 */

/** Une adresse de retour n'est acceptée que si elle reste sur ce site. */
export function suiteSure(brute) {
  if (typeof brute !== 'string' || !brute.startsWith('/') || brute.startsWith('//') || brute.includes('\\')) return '/';
  if (brute.startsWith('/decouvrir')) return '/';
  return brute;
}

async function appeler(chemin, corps) {
  const res = await fetch(`/api${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(corps ? { 'Content-Type': 'application/json' } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Erreur ${res.status}`);
    err.statut = res.status;
    throw err;
  }
  return data;
}

export const auth = {
  config: () => appeler('/auth/config'),
  moi: () => appeler('/auth/me'),
  connexion: (corps) => appeler('/auth/login', { ...corps, client: 'web' }),
  inscription: (corps) => appeler('/auth/register', corps),
  deconnexion: () => appeler('/auth/logout', {}),
};

export function Entrer({ t, session, config, suite, expiree, focus, onSession }) {
  const [mode, setMode] = useState('connexion');
  const [form, setForm] = useState({ username: '', password: '', displayName: '' });
  const [erreur, setErreur] = useState(null);
  const [attente, setAttente] = useState(false);
  const champ = useRef(null);

  useEffect(() => {
    if (focus && champ.current) champ.current.focus({ preventScroll: true });
  }, [focus]);

  const changer = (cle) => (e) => setForm((f) => ({ ...f, [cle]: e.target.value }));

  async function envoyer(e) {
    e.preventDefault();
    setErreur(null);
    setAttente(true);
    try {
      if (mode === 'connexion') await auth.connexion({ username: form.username, password: form.password });
      else await auth.inscription(form);
      window.location.assign(suiteSure(suite));
    } catch (err) {
      setErreur(t.erreurs[err.statut] || err.message);
      setAttente(false);
    }
  }

  async function sortir() {
    try { await auth.deconnexion(); } catch { /* la session est déjà fermée */ }
    onSession(null);
  }

  const user = session?.user;

  return (
    <div className="entrer">
      <p className="entrer__kicker">{t.kicker}</p>
      <h2 className="entrer__titre">{t.titre}</h2>

      {user ? (
        <div className="entrer__connecte">
          <p className="entrer__bonjour">{t.connecte(user.displayName || user.username)}</p>
          <a className="bouton bouton--or" href={suiteSure(suite)}>
            <LogIn aria-hidden="true" /> {t.ouvrir}
          </a>
          <button type="button" className="bouton bouton--discret" onClick={sortir}>
            <LogOut aria-hidden="true" /> {t.deconnecter}
          </button>
        </div>
      ) : (
        <>
          {config?.needsSetup && <p className="entrer__note">{t.installation}</p>}
          {config?.signupOpen && (
            <div className="entrer__modes" role="tablist" aria-label={t.titre}>
              {[['connexion', t.connexion], ['inscription', t.inscription]].map(([cle, label]) => (
                <button
                  key={cle}
                  type="button"
                  role="tab"
                  aria-selected={mode === cle}
                  className={mode === cle ? 'est-choisi' : undefined}
                  onClick={() => { setMode(cle); setErreur(null); }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {expiree && mode === 'connexion' && <p className="entrer__note">{t.expiree}</p>}
          <form className="entrer__form" onSubmit={envoyer} noValidate>
            <label className="champ">
              <span>{t.identifiant}</span>
              <input
                ref={champ}
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={form.username}
                onChange={changer('username')}
                required
              />
            </label>
            {mode === 'inscription' && (
              <label className="champ">
                <span>{t.nom} <small>{t.nomAide}</small></span>
                <input name="displayName" autoComplete="nickname" value={form.displayName} onChange={changer('displayName')} />
              </label>
            )}
            <label className="champ">
              <span>{t.motDePasse}{mode === 'inscription' && <small> {t.motDePasseAide}</small>}</span>
              <input
                name="password"
                type="password"
                autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={changer('password')}
                required
              />
            </label>
            {erreur && <p className="entrer__erreur" role="alert">{erreur}</p>}
            <button type="submit" className="bouton bouton--or bouton--plein" disabled={attente}>
              {mode === 'connexion' ? <LogIn aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
              {attente ? t.attente : (mode === 'connexion' ? t.seConnecter : t.creer)}
            </button>
          </form>
          {config && !config.signupOpen && <p className="entrer__note entrer__note--bas">{t.fermee}</p>}
        </>
      )}
    </div>
  );
}
