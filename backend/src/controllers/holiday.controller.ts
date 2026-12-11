import { crudController } from './crud.controller.ts';
import { HolidayModel } from '../models/holiday.model.ts';
import { schemas } from '../validators/index.ts';
export const HolidayController = crudController('holidays', HolidayModel, schemas['holidays']);
