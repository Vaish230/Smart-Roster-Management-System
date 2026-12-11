import type { Request, Response } from 'express';
import { z } from 'zod';
import { RosterService } from '../services/roster.service.ts';
import { AuditModel } from '../models/roster.model.ts';
import { monthOf, overrideSchema } from '../validators/index.ts';
export const RosterController = {
  get: async (q: Request, res: Response) => void res.json(await RosterService.get(monthOf(q.params.month))),
  setOverride: async (q: Request, res: Response) => void res.json(await RosterService.setOverride(monthOf(q.params.month), overrideSchema.parse(q.body))),
  suggestions: async (q: Request, res: Response) => {
    const bp = z.coerce.number().int().parse(q.query.bp), date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(q.query.date);
    res.json(await RosterService.suggestions(monthOf(q.params.month), bp, date));
  },
  publish: async (q: Request, res: Response) => {
    const r = await RosterService.publish(monthOf(q.params.month));
    if (!r.ok) return void res.status(409).json({ error: 'Mandatory conflicts remain', count: r.count, conflicts: r.conflicts });
    res.json(r);
  },
  audit: async (_q: Request, res: Response) => void res.json(await AuditModel.recent()),
};
