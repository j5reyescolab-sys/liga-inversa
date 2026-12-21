import { Router } from 'express';

/**
 * Futuro punto de persistencia (PostgreSQL). En la fase 1 el estado vive en el cliente
 * (localStorage tras la interfaz `GameRepository`); estos endpoints fijan el contrato.
 */
export const leagueRouter = Router();

leagueRouter.get('/state', (_req, res) => {
  res.status(501).json({ error: 'not_implemented', message: 'La persistencia en servidor llegará con PostgreSQL.' });
});

leagueRouter.put('/state', (_req, res) => {
  res.status(501).json({ error: 'not_implemented' });
});
