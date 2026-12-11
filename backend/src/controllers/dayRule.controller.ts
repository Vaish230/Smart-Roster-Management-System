import { crudController } from './crud.controller.ts';
import { DayRuleModel } from '../models/dayRule.model.ts';
import { schemas } from '../validators/index.ts';
export const DayRuleController = crudController('day-rules', DayRuleModel, schemas['day-rules']);
