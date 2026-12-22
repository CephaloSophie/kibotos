/* =============================================================================
 * BACK-OFFICE · shared/dialog-errors — lecture d'une erreur pour les popups.
 * -----------------------------------------------------------------------------
 * Fonction PURE (aucune dépendance Angular, testée par
 * back-office/server/src/backOfficeDialogs.test.ts) : d'une réponse HTTP, d'une
 * Error ou d'un texte, elle tire le message, les points détaillés et la réponse
 * brute qu'affiche `DialogService.error()`.
 * ========================================================================== */

export type DialogTone = 'info' | 'success' | 'warning' | 'danger' | 'error';

/** Une ligne de détail : texte simple, ou libellé + valeur, avec un ton éventuel. */
export interface DialogDetail {
  label?: string;
  text: string;
  tone?: DialogTone;
}

/** Erreur réduite à ce qu'un admin doit lire. */
export interface DescribedError {
  message: string;
  details: DialogDetail[];
  technical?: string;
}

/**
 * Extrait d'une erreur (HttpErrorResponse, Error, chaîne, objet de l'API admin)
 * un message lisible, les points détaillés (`issues`, `errors`, champs) et la
 * réponse brute. Fonction PURE (testable sans Angular).
 */
export function describeError(err: unknown, fallback = 'Une erreur inattendue est survenue.'): DescribedError {
  if (err == null) return { message: fallback, details: [] };
  if (typeof err === 'string') return { message: err, details: [] };
  const e = err as Record<string, unknown>;
  const body = (e['error'] && typeof e['error'] === 'object' ? e['error'] : null) as Record<string, unknown> | null;
  const details: DialogDetail[] = [];
  let message = '';
  if (body) {
    message = String(body['error'] ?? body['message'] ?? '');
    for (const key of ['issues', 'errors', 'details']) {
      const list = body[key];
      if (!Array.isArray(list)) continue;
      for (const it of list) {
        if (typeof it === 'string') { details.push({ text: it, tone: 'error' }); continue; }
        if (it && typeof it === 'object') {
          const o = it as Record<string, unknown>;
          const text = String(o['message'] ?? o['msg'] ?? JSON.stringify(o));
          const where = o['where'] ?? o['path'] ?? o['field'];
          const level = o['level'] === 'warning' ? 'warning' : o['level'] === 'info' ? 'info' : 'error';
          details.push({ label: where != null ? String(Array.isArray(where) ? where.join('.') : where) : undefined, text, tone: level });
        }
      }
    }
  } else if (typeof e['error'] === 'string') {
    message = e['error'] as string;
  }
  if (!message && typeof e['message'] === 'string') message = e['message'] as string;
  const status = typeof e['status'] === 'number' ? e['status'] as number : null;
  if (status != null) {
    const label = status === 0 ? 'Serveur injoignable (réseau, CORS ou serveur arrêté)'
      : status === 401 ? 'Session expirée : reconnectez-vous'
      : status === 403 ? 'Droits insuffisants pour cette action'
      : status === 404 ? 'Ressource introuvable (supprimée entre-temps ?)'
      : status === 409 ? 'Conflit : la ressource a changé ou existe déjà'
      : status === 429 ? 'Trop de requêtes : patientez une minute'
      : status >= 500 ? 'Erreur du serveur' : `Requête refusée (${status})`;
    details.push({ label: `HTTP ${status}`, text: label, tone: status >= 500 || status === 0 ? 'error' : 'warning' });
    // Le message générique d'Angular (« Http failure response for … ») n'apprend rien.
    if (!body?.['error'] && !body?.['message'] && /^Http failure/.test(message)) message = '';
  }
  let technical: string | undefined;
  if (body) { try { technical = JSON.stringify(body, null, 2); } catch { /* circulaire */ } }
  else if (err instanceof Error && err.stack) technical = err.stack;
  if (typeof e['url'] === 'string') technical = `${e['url']}\n${technical ?? ''}`.trim();
  return { message: message || fallback, details, technical };
}
