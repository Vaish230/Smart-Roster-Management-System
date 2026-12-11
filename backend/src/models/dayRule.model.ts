import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const DayRuleModel = createModel(prisma.dayRule as any);
