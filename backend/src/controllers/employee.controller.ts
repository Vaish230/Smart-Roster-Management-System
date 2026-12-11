import { crudController } from './crud.controller.ts';
import { EmployeeModel } from '../models/employee.model.ts';
import { schemas } from '../validators/index.ts';
export const EmployeeController = crudController('employees', EmployeeModel, schemas['employees']);
