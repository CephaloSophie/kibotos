import express from 'express';
import { respond } from '../../core/http/respond.js';
import { collectionOverview } from './services/collectionOverview.js';
import { rarityBreakdown } from './services/rarityBreakdown.js';
import { recomputeCounters } from './services/recomputeCounters.js';

export const statsRoutes = express.Router();

statsRoutes.get('/', respond(collectionOverview));
statsRoutes.get('/rarities', respond(rarityBreakdown));
statsRoutes.post('/recompute', respond(recomputeCounters));
