import { useEffect, useState } from 'react';
import { session as sessionApi } from '../entree/session.js';

/** La session ouverte et l'état des inscriptions : la page 0 s'y adapte. */
export function useSession() {
  const [session, setSession] = useState(undefined);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    sessionApi.moi().then((d) => setSession({ user: d.user })).catch(() => setSession(null));
    sessionApi.config().then(setConfig).catch(() => setConfig({ signupOpen: false }));
  }, []);

  return { session, setSession, config };
}
