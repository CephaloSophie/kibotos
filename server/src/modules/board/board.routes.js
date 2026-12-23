import express from 'express';
import { respond } from '../../core/http/respond.js';
import { getBoard } from './services/getBoard.js';

export const boardRoutes = express.Router();

boardRoutes.get('/', respond(getBoard));
