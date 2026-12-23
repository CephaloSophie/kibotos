import express from 'express';
import { respond } from '../../../core/http/respond.js';
import { createPlayer } from './services/createPlayer.js';
import { findPlayerByUsername } from './services/findPlayerByUsername.js';
import { getPlayer } from './services/getPlayer.js';
import { grantToPlayer } from './services/grantToPlayer.js';
import { listPlayerOperations } from './services/listPlayerOperations.js';
import { listPlayers } from './services/listPlayers.js';
import { setPlayerPassword } from './services/setPlayerPassword.js';
import { updatePlayer } from './services/updatePlayer.js';

/**
 * Les joueurs, pour le back-office. L'équipe n'est plus ici : elle a ses
 * comptes dans le back-office, et tout compte créé d'ici est collectionneur.
 */
export const playersAdminRoutes = express.Router();

playersAdminRoutes.get('/', respond(listPlayers));
playersAdminRoutes.get('/by-username/:username', respond(findPlayerByUsername));
playersAdminRoutes.post('/', respond(createPlayer, 201));
playersAdminRoutes.get('/:id', respond(getPlayer));
playersAdminRoutes.patch('/:id', respond(updatePlayer));
playersAdminRoutes.post('/:id/password', respond(setPlayerPassword));
playersAdminRoutes.post('/:id/grants', respond(grantToPlayer));
playersAdminRoutes.get('/:id/operations', respond(listPlayerOperations));
