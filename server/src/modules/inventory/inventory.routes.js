import express from 'express';
import { respond } from '../../core/http/respond.js';
import { abandonSession } from './services/abandonSession.js';
import { closeSession } from './services/closeSession.js';
import { confirmRest } from './services/confirmRest.js';
import { countLine } from './services/countLine.js';
import { getSession } from './services/getSession.js';
import { inventoryCards } from './services/inventoryCards.js';
import { inventoryIssues } from './services/inventoryIssues.js';
import { inventoryOverview } from './services/inventoryOverview.js';
import { inventorySeries } from './services/inventorySeries.js';
import { listSessions } from './services/listSessions.js';
import { openSession } from './services/openSession.js';

export const inventoryRoutes = express.Router();

inventoryRoutes.get('/overview', respond(inventoryOverview));
inventoryRoutes.get('/series', respond(inventorySeries));
inventoryRoutes.get('/cards', respond(inventoryCards));
inventoryRoutes.get('/issues', respond(inventoryIssues));
inventoryRoutes.post('/sessions', respond(openSession, 201));
inventoryRoutes.get('/sessions', respond(listSessions));
inventoryRoutes.get('/sessions/:id', respond(getSession));
inventoryRoutes.patch('/sessions/:id/lines/:lineId', respond(countLine));
inventoryRoutes.post('/sessions/:id/confirm-rest', respond(confirmRest));
inventoryRoutes.post('/sessions/:id/close', respond(closeSession));
inventoryRoutes.post('/sessions/:id/abandon', respond(abandonSession));
