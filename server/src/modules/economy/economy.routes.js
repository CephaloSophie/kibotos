import express from 'express';
import { respond } from '../../core/http/respond.js';
import { addScan } from './services/addScan.js';
import { claimDailyDiamonds } from './services/claimDailyDiamonds.js';
import { convertDiamonds } from './services/convertDiamonds.js';
import { getEconomy } from './services/getEconomy.js';
import { getScans } from './services/getScans.js';
import { listOperations } from './services/listOperations.js';
import { purchaseOffer } from './services/purchaseOffer.js';

/**
 * L'économie, vue du joueur : diamants, VIP, scans, classeurs, boutique.
 * Tant que le back-office n'a rien publié, `enabled: false` et aucun écran ne
 * s'affiche.
 */
export const economyRoutes = express.Router();

economyRoutes.get('/', respond(getEconomy));
economyRoutes.post('/connexion', respond(claimDailyDiamonds));
economyRoutes.post('/binders', respond(convertDiamonds));
economyRoutes.post('/purchases', respond(purchaseOffer));
economyRoutes.get('/scans', respond(getScans));
economyRoutes.post('/scans', respond(addScan));
economyRoutes.get('/operations', respond(listOperations));
