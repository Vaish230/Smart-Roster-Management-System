import { crudController } from './crud.controller.ts';
import { BrandModel } from '../models/brand.model.ts';
import { schemas } from '../validators/index.ts';
export const BrandController = crudController('brands', BrandModel, schemas['brands']);
