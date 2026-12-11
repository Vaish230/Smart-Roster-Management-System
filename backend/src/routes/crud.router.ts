import { Router } from 'express';
import type { crudController } from '../controllers/crud.controller.ts';
export function crudRouter(c: ReturnType<typeof crudController>) {
  const r = Router();
  r.get('/', c.list); r.post('/', c.create); r.put('/:id', c.update); r.delete('/:id', c.remove);
  return r;
}
