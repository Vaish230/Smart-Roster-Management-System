import { crudController } from './crud.controller.ts';
import { PodModel } from '../models/pod.model.ts';
import { schemas } from '../validators/index.ts';
export const PodController = crudController('pods', PodModel, schemas['pods']);
