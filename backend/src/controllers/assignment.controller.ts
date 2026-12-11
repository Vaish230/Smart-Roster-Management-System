import { crudController } from './crud.controller.ts';
import { AssignmentModel } from '../models/assignment.model.ts';
import { schemas } from '../validators/index.ts';
export const AssignmentController = crudController('assignments', AssignmentModel, schemas['assignments']);
