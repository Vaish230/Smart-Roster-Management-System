import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const AssignmentModel = createModel(prisma.assignment as any);
