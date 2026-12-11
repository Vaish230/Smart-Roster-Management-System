import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const EmployeeModel = createModel(prisma.employee as any);
