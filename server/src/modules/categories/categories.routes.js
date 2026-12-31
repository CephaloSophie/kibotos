import express from 'express';
import { respond } from '../../core/http/respond.js';
import { listCategories } from './services/listCategories.js';

export const categoriesRoutes = express.Router();

categoriesRoutes.get('/', respond(listCategories));
