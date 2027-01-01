import express from 'express';
import { respond } from '../../core/http/respond.js';
import { listBookSeries } from './services/listBookSeries.js';
import { readBookCards } from './services/readBookCards.js';

export const tradebookRoutes = express.Router();

tradebookRoutes.get('/', respond(listBookSeries));
tradebookRoutes.get('/cards', respond(readBookCards));
