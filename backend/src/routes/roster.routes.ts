import { Router } from 'express';
import { RosterController as C } from '../controllers/roster.controller.ts';
const r = Router();
r.get('/rosters/:month', C.get); r.put('/rosters/:month/overrides', C.setOverride);
r.get('/rosters/:month/suggestions', C.suggestions); r.post('/rosters/:month/publish', C.publish); r.get('/audit', C.audit);
export default r;
