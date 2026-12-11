import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const HolidayModel = createModel(prisma.publicHoliday as any);
