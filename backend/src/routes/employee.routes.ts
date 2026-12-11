import { crudRouter } from './crud.router.ts';
import { EmployeeController } from '../controllers/employee.controller.ts';
export default crudRouter(EmployeeController);
