import { prisma } from '../config/prisma.ts';
import type { EngineInput } from '../scheduling/engine.ts';
const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
// Reads database rows and maps them to the pure scheduling engine's input.
export async function loadEngineInput(month: string): Promise<EngineInput> {
  const [emps, bps, asg, un, hol, ov] = await Promise.all([
    prisma.employee.findMany(),
    prisma.brandProcess.findMany({ where: { active: true, brand: { active: true } }, include: { brand: true, process: true, dayRules: true } }),
    prisma.assignment.findMany(), prisma.unavailability.findMany({ where: { status: { in: ['APPROVED', 'PENDING'] } } }),
    prisma.publicHoliday.findMany(), prisma.rosterOverride.findMany({ where: { month } }),
  ]);
  return {
    month,
    emps: emps.map(e => ({ id: e.id, name: e.name, active: e.active, offType: e.offType, offDay: e.offDay, prefOffDay: e.prefOffDay })),
    bps: bps.map(b => ({ id: b.id, label: `${b.brand.name} / ${b.process.name}`, policy: b.policy, minStaff: b.minStaff,
      rules: Object.fromEntries(b.dayRules.map(r => [r.dayOfWeek, { open: r.isOpen ?? undefined, min: r.minStaff ?? undefined }])) })),
    assigns: asg.map(a => ({ emp: a.employeeId, bp: a.brandProcessId, from: iso(a.startDate), to: iso(a.endDate) })),
    unav: un.map(u => ({ emp: u.employeeId, from: iso(u.startDate)!, to: iso(u.endDate)!, type: u.type, status: u.status })),
    holidays: hol.map(h => iso(h.date)!),
    overrides: Object.fromEntries(ov.map(o => [`${o.employeeId}|${iso(o.date)}`, o.mode === 'WORK' ? 'W' : 'O'])),
  };
}
export const podMap = async () => new Map((await prisma.employee.findMany()).map(e => [e.id, e.podId]));
