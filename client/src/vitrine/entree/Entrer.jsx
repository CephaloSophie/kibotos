import { useEffect, useRef, useState } from 'react';
import { ChoixMode } from './ChoixMode.jsx';
import { Connecte } from './Connecte.jsx';
import { FormulaireEntree } from './FormulaireEntree.jsx';
import { session as sessionApi } from './session.js';
import { suiteSure } from './suiteSure.js';

/**
 * La page 0, l'intérieur noir mat de la couverture : on y entre dans Kibôtos,
 * puis l'application s'ouvre à l'adresse demandée avant la connexion.
 */
export function Entrer({ t, session, config, suite, expiree, focus, onSession }) {
  const [mode, setMode] = useState('connexion');
  const [form, setForm] = useState({ username: '', password: '', displayName: '' });
  const [erreur, setErreur] = useState(null);
  const [attente, setAttente] = useState(false);
  const champ = useRef(null);

  useEffect(() => {
    if (focus && champ.current) champ.current.focus({ preventScroll: true });
  }, [focus]);

  const changer = (cle, valeur) => setForm((f) => ({ ...f, [cle]: valeur }));
  const choisirMode = (choix) => { setMode(choix); setErreur(null); };

  async function envoyer(e) {
    e.preventDefault();
    setErreur(null);
    setAttente(true);
    try {
      if (mode === 'connexion') await sessionApi.connexion({ username: form.username, password: form.password });
      else await sessionApi.inscription(form);
      window.location.assign(suiteSure(suite));
    } catch (err) {
      setErreur(t.erreurs[err.statut] || err.message);
      setAttente(false);
    }
  }

  async function sortir() {
    try { await sessionApi.deconnexion(); } catch { /* la session est déjà fermée */ }
    onSession(null);
  }

  const user = session?.user;

  return (
    <div className="entrer">
      <p className="entrer__kicker">{t.kicker}</p>
      <h2 className="entrer__titre">{t.titre}</h2>

      {user ? (
        <Connecte t={t} user={user} suite={suite} onSortir={sortir} />
      ) : (
        <>
          {config?.needsSetup && <p className="entrer__note">{t.installation}</p>}
          {config?.signupOpen && <ChoixMode t={t} mode={mode} onMode={choisirMode} />}
          {expiree && mode === 'connexion' && <p className="entrer__note">{t.expiree}</p>}
          <FormulaireEntree
            t={t}
            mode={mode}
            champ={champ}
            form={form}
            onChange={changer}
            erreur={erreur}
            attente={attente}
            onSubmit={envoyer}
          />
          {config && !config.signupOpen && <p className="entrer__note entrer__note--bas">{t.fermee}</p>}
        </>
      )}
    </div>
  );
}
