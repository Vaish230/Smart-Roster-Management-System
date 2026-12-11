import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const BrandProcessModel = createModel(prisma.brandProcess as any);
