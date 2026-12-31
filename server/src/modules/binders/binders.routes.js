import express from 'express';
import { respond } from '../../core/http/respond.js';
import { exportBinder } from './services/exportBinder.js';
import { importBinder } from './services/importBinder.js';

/**
 * Classeurs : une série telle qu'un collectionneur l'a remplie.
 *
 * Format `kibotos-binder/1` :
 *   series    → la série visée (catégorie, code, langue, nom)
 *   settings  → réglages du collectionneur (surnom, nombre de fois, noms des
 *               niveaux, pochettes, couleur, objectif, notes, suivi)
 *   cards     → cartes possédées, avec leurs exemplaires datés
 *   definition → la série entière, **seulement si elle est privée** : un autre
 *               compte (ou le même, ailleurs) peut la recréer à l'import.
 *
 * Un classeur d'une série du catalogue ne transporte que des références :
 * il se recharge sur toute installation qui publie la même série.
 */
export const bindersRoutes = express.Router();

bindersRoutes.get('/:seriesId/export', respond(exportBinder));
bindersRoutes.post('/import', respond(importBinder, 201));
