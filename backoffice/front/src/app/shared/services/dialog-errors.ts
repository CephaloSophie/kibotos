export type DialogTone = 'info' | 'success' | 'warning' | 'danger' | 'error';

/** Une ligne de détail : texte simple, ou libellé + valeur, avec un ton éventuel. */
export interface DialogDetail {
  label?: string;
  text: string;
  tone?: DialogTone;
}

/** Une erreur réduite à ce que l'équipe doit lire. */
export interface DescribedError {
  message: string;
  details: DialogDetail[];
  technical?: string;
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

const STATUS_LABELS: Readonly<Record<number, string>> = {
  0: 'Serveur injoignable (réseau, CORS ou serveur arrêté)',
  401: 'Session expirée : reconnectez-vous',
  403: 'Droits insuffisants pour cette action',
  404: 'Ressource introuvable (supprimée entre-temps ?)',
  409: 'Conflit : la ressource a changé ou existe déjà',
  429: 'Trop de requêtes : patientez une minute',
};

function statusDetail(status: number): DialogDetail {
  const broken = status === 0 || status >= 500;
  const text = STATUS_LABELS[status] ?? (broken ? 'Erreur du serveur' : `Requête refusée (${status})`);
  return { label: `HTTP ${status}`, text, tone: broken ? 'error' : 'warning' };
}

/** Un problème du serveur : un texte, ou un message avec l'endroit où il se trouve. */
function issueDetail(issue: unknown): DialogDetail[] {
  if (typeof issue === 'string') return [{ text: issue, tone: 'error' }];
  if (!isFields(issue)) return [];
  const where = issue['where'] ?? issue['path'] ?? issue['field'];
  const level = issue['level'];
  return [{
    label: where == null ? undefined : String(Array.isArray(where) ? where.join('.') : where),
    text: String(issue['message'] ?? issue['msg'] ?? JSON.stringify(issue)),
    tone: level === 'warning' || level === 'info' ? level : 'error',
  }];
}

const issuesOf = (body: Fields): DialogDetail[] => ['issues', 'errors', 'details']
  .flatMap((key) => (Array.isArray(body[key]) ? body[key] as unknown[] : []))
  .flatMap(issueDetail);

/** Ce que dit le serveur, sinon ce que dit le navigateur. */
function messageOf(error: Fields, body: Fields | null): string {
  const said = body ? body['error'] ?? body['message'] : error['error'];
  if (said && (body || typeof said === 'string')) return String(said);
  const own = typeof error['message'] === 'string' ? error['message'] : '';
  // Le message d'Angular (« Http failure response for … ») n'apprend rien de plus que le code.
  return typeof error['status'] === 'number' && own.startsWith('Http failure') ? '' : own;
}

function rawOf(error: Fields, body: Fields | null): string | undefined {
  let raw: string | undefined;
  if (body) {
    try { raw = JSON.stringify(body, null, 2); } catch { /* une réponse circulaire ne s'affiche pas */ }
  } else if (error instanceof Error) {
    raw = error.stack;
  }
  return typeof error['url'] === 'string' ? `${error['url']}\n${raw ?? ''}`.trim() : raw || undefined;
}

/**
 * D'une réponse HTTP, d'une `Error` ou d'un texte : le message à montrer, les
 * points détaillés et la réponse brute qu'affiche `DialogService.error()`.
 */
export function describeError(err: unknown, fallback = 'Une erreur inattendue est survenue.'): DescribedError {
  if (err == null) return { message: fallback, details: [] };
  if (!isFields(err)) return { message: typeof err === 'string' ? err : fallback, details: [] };
  const body = isFields(err['error']) ? err['error'] : null;
  const details = body ? issuesOf(body) : [];
  if (typeof err['status'] === 'number') details.push(statusDetail(err['status']));
  return { message: messageOf(err, body) || fallback, details, technical: rawOf(err, body) };
}
