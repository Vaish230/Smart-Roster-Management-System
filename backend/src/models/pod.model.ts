import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const PodModel = createModel(prisma.pod as any);
