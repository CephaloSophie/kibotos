import { LogIn, UserPlus } from 'lucide-react';

/** Connexion ou inscription : les mêmes champs, et le nom affiché en plus pour s'inscrire. */
export function FormulaireEntree({ t, mode, champ, form, onChange, erreur, attente, onSubmit }) {
  const changer = (cle) => (e) => onChange(cle, e.target.value);
  return (
    <form className="entrer__form" onSubmit={onSubmit} noValidate>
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
  );
}
