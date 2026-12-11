import { crudController } from './crud.controller.ts';
import { UnavailabilityModel } from '../models/unavailability.model.ts';
import { schemas } from '../validators/index.ts';
export const UnavailabilityController = crudController('unavailability', UnavailabilityModel, schemas['unavailability']);
