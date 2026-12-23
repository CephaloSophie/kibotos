import express from 'express';
import { respond } from '../../core/http/respond.js';
import { cancelMovement } from './services/cancelMovement.js';
import { createMovement } from './services/createMovement.js';
import { listMovements } from './services/listMovements.js';

export const movementsRoutes = express.Router();

movementsRoutes.post('/', respond(createMovement, 201));
movementsRoutes.get('/', respond(listMovements));
movementsRoutes.delete('/:id', respond(cancelMovement));
