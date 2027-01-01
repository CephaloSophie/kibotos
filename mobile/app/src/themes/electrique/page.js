/** Le schéma, son disjoncteur et son levier. */
import { $ } from './outils.js';

export const menu = { open: false, energized: false, timers: [], wiring: null };

export const $menu = $('#menu'), breaker = $('#breaker'), lever = $('#lever');
