import type { Request, Response } from 'express';
import { z } from 'zod';
import type { Model } from '../models/base.model.ts';
import { withImpact } from '../services/impact.service.ts';
import { monthOf } from '../validators/index.ts';
// Validates input, calls the model, and returns the roster impact of the change.
export function crudController(name: string, model: Model, schema: z.ZodObject<any>) {
  const id = (q: Request) => z.coerce.number().int().parse(q.params.id), month = (q: Request) => monthOf(q.query.month);
  return {
    list: async (_q: Request, res: Response) => void res.json(await model.list()),
    create: async (q: Request, res: Response) => { const data = schema.parse(q.body); res.status(201).json(await withImpact(month(q), `create ${name}`, () => model.create(data))); },
    update: async (q: Request, res: Response) => { const data = schema.partial().parse(q.body); res.json(await withImpact(month(q), `update ${name}/${q.params.id}`, () => model.update(id(q), data))); },
    remove: async (q: Request, res: Response) => void res.json(await withImpact(month(q), `delete ${name}/${q.params.id}`, () => model.remove(id(q)))),
  };
}
