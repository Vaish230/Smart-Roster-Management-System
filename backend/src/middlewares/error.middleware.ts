import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
export function errorHandler(err: any, _q: Request, res: Response, _n: NextFunction) {
  if (err instanceof ZodError) return void res.status(400).json({ error: 'Validation failed', issues: err.issues });
  if (err?.code === 'P2025') return void res.status(404).json({ error: 'Not found' });
  if (err?.code === 'P2002' || err?.code === 'P2003') return void res.status(409).json({ error: 'Conflicts with existing data', code: err.code });
  console.error(err); res.status(500).json({ error: 'Internal error' });
}
