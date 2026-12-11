import { crudRouter } from './crud.router.ts';
import { PodController } from '../controllers/pod.controller.ts';
export default crudRouter(PodController);
