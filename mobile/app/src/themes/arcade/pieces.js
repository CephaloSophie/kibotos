/** Les pièces de la borne : l'écran, ce qui s'ouvre par-dessus, les messages. */
import { $ } from './outils.js';

export let screen, layer, toastEl;
export function trouverPieces() { screen = $('#screen'); layer = $('#layer'); toastEl = $('#toast'); }
