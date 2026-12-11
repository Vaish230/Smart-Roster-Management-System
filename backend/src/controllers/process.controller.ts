import { crudController } from './crud.controller.ts';
import { ProcessModel } from '../models/process.model.ts';
import { schemas } from '../validators/index.ts';
export const ProcessController = crudController('processes', ProcessModel, schemas['processes']);
