import express from 'express';
import { respond } from '../../../core/http/respond.js';
import { createCategory } from './services/createCategory.js';
import { deleteCategory } from './services/deleteCategory.js';
import { listAllCategories } from './services/listAllCategories.js';
import { publishCategory } from './services/publishCategory.js';
import { submitCategory } from './services/submitCategory.js';
import { updateCategory } from './services/updateCategory.js';
import { withdrawCategory } from './services/withdrawCategory.js';

export const categoriesAdminRoutes = express.Router();

categoriesAdminRoutes.get('/', respond(listAllCategories));
categoriesAdminRoutes.post('/', respond(createCategory, 201));
categoriesAdminRoutes.patch('/:id', respond(updateCategory));
categoriesAdminRoutes.delete('/:id', respond(deleteCategory));
categoriesAdminRoutes.post('/:id/submit', respond(submitCategory, 201));
categoriesAdminRoutes.post('/:id/withdraw', respond(withdrawCategory));
categoriesAdminRoutes.post('/:id/publish', respond(publishCategory));
