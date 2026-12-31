import express from 'express';
import { respond } from '../../core/http/respond.js';
import { identifyCard } from './services/identifyCard.js';

export const cardsRoutes = express.Router();

cardsRoutes.get('/identify', respond(identifyCard));
