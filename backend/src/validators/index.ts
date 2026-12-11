import { z } from 'zod';
const date = z.coerce.date(), dow = z.number().int().min(0).max(6);
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const monthOf = (q: unknown) => monthSchema.parse(q ?? new Date().toISOString().slice(0, 7));
export const overrideSchema = z.object({ employeeId: z.number().int(), date, mode: z.enum(['WORK', 'OFF']).nullable() });
export const schemas = {
  employees: z.object({ name: z.string().min(1), email: z.string().email().optional(), podId: z.number().int(), active: z.boolean().optional(), offType: z.enum(['FIXED', 'FLEXIBLE']).optional(), offDay: dow.optional(), prefOffDay: dow.optional() }),
  pods: z.object({ name: z.string().min(1), leadId: z.number().int().nullable().optional() }),
  brands: z.object({ name: z.string().min(1), active: z.boolean().optional() }),
  processes: z.object({ name: z.string().min(1) }),
  'brand-processes': z.object({ brandId: z.number().int(), processId: z.number().int(), policy: z.enum(['ALL_DAYS', 'EXCL_HOLIDAYS', 'EXCL_SUNDAYS_HOLIDAYS']).optional(), minStaff: z.number().int().min(0).optional(), active: z.boolean().optional() }),
  'day-rules': z.object({ brandProcessId: z.number().int(), dayOfWeek: dow, isOpen: z.boolean().nullable().optional(), minStaff: z.number().int().min(0).nullable().optional() }),
  assignments: z.object({ employeeId: z.number().int(), brandProcessId: z.number().int(), startDate: date.optional(), endDate: date.optional(), isCover: z.boolean().optional() }),
  unavailability: z.object({ employeeId: z.number().int(), startDate: date, endDate: date, type: z.enum(['LEAVE', 'COMP_OFF', 'OTHER']), status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(), reason: z.string().optional() }),
  holidays: z.object({ date, name: z.string().min(1) }),
};
