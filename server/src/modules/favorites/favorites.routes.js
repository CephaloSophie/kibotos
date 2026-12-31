import express from 'express';
import { respond } from '../../core/http/respond.js';
import { createFavorite } from './services/createFavorite.js';
import { deleteFavorite } from './services/deleteFavorite.js';
import { listFavorites } from './services/listFavorites.js';
import { toggleFavoriteCard } from './services/toggleFavoriteCard.js';
import { updateFavorite } from './services/updateFavorite.js';

export const favoritesRoutes = express.Router();

favoritesRoutes.get('/', respond(listFavorites));
favoritesRoutes.post('/', respond(createFavorite, 201));
favoritesRoutes.patch('/:id', respond(updateFavorite));
favoritesRoutes.delete('/:id', respond(deleteFavorite));
favoritesRoutes.post('/:id/cards/:cardId', respond(toggleFavoriteCard));
