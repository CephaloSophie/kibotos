/** La lecture attend la réponse de l'utilisateur. */
import { natifMode } from './rafale.js';

export function pauseLecture(e) { if (e.natif) natifPause(e); else webPause(e); }
function natifPause(e) { natifMode(e, 'arret'); }
function webPause(e) { e.enConfirmation = true; }
