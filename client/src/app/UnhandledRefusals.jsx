import { useEffect } from 'react';
import { ApiError } from '../shared/api/client.js';
import { useToast } from '../shared/ui/ToastProvider.jsx';

/**
 * Le filet : une écriture refusée par le serveur, qu'aucun écran n'a prise en
 * charge, se dit au lieu de se perdre. La session expirée a déjà sa réponse,
 * le retour à la connexion.
 */
export function UnhandledRefusals() {
  const toast = useToast();

  useEffect(() => {
    const onRejection = (event) => {
      if (!(event.reason instanceof ApiError) || event.reason.status === 401) return;
      event.preventDefault();
      toast.error(event.reason.message);
    };
    window.addEventListener('unhandledrejection', onRejection);
    return () => window.removeEventListener('unhandledrejection', onRejection);
  }, [toast]);

  return null;
}
