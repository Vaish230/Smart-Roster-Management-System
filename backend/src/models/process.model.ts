import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const ProcessModel = createModel(prisma.process as any);
