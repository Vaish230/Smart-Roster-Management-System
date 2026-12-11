import { Router } from 'express';
import employees from './employee.routes.ts'; import pods from './pod.routes.ts'; import brands from './brand.routes.ts'; import processes from './process.routes.ts';
import brandProcesses from './brandProcess.routes.ts'; import dayRules from './dayRule.routes.ts'; import assignments from './assignment.routes.ts';
import unavailability from './unavailability.routes.ts'; import holidays from './holiday.routes.ts'; import roster from './roster.routes.ts';
const api = Router();
api.use('/employees', employees); api.use('/pods', pods); api.use('/brands', brands); api.use('/processes', processes);
api.use('/brand-processes', brandProcesses); api.use('/day-rules', dayRules); api.use('/assignments', assignments);
api.use('/unavailability', unavailability); api.use('/holidays', holidays); api.use(roster);
export default api;
