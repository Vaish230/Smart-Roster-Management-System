import { crudController } from './crud.controller.ts';
import { BrandProcessModel } from '../models/brandProcess.model.ts';
import { schemas } from '../validators/index.ts';
export const BrandProcessController = crudController('brand-processes', BrandProcessModel, schemas['brand-processes']);
