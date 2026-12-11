import { prisma } from '../config/prisma.ts';
import { createModel } from './base.model.ts';
export const UnavailabilityModel = createModel(prisma.unavailability as any);
