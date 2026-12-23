import express from 'express';
import { respond } from '../../../core/http/respond.js';
import { applyPublication } from './services/applyPublication.js';
import { economyByDay } from './services/economyByDay.js';
import { economySummary } from './services/economySummary.js';
import { getPublicationState } from './services/getPublicationState.js';

/** L'économie, vue du back-office : ce que Kibôtos a reçu, et les chiffres du jour. */
export const economyAdminRoutes = express.Router();

economyAdminRoutes.get('/', respond(getPublicationState));
economyAdminRoutes.put('/publication', respond(applyPublication));
economyAdminRoutes.get('/days', respond(economyByDay));
economyAdminRoutes.get('/summary', respond(economySummary));
