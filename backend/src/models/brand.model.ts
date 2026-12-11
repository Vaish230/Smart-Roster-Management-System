import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const BrandModel = createModel(prisma.brand as any);
