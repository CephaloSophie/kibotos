import { LogIn, LogOut } from 'lucide-react';
import { suiteSure } from './suiteSure.js';

/** Une session est déjà ouverte : aller à sa collection, ou la fermer. */
export function Connecte({ t, user, suite, onSortir }) {
  return (
    <div className="entrer__connecte">
      <p className="entrer__bonjour">{t.connecte(user.displayName || user.username)}</p>
      <a className="bouton bouton--or" href={suiteSure(suite)}>
        <LogIn aria-hidden="true" /> {t.ouvrir}
      </a>
      <button type="button" className="bouton bouton--discret" onClick={onSortir}>
        <LogOut aria-hidden="true" /> {t.deconnecter}
      </button>
    </div>
  );
}
