import { PrismaClient } from '@prisma/client';
import * as D from './seed-data.ts';
const p = new PrismaClient();
async function main() {
  if (await p.employee.count()) return console.log('Already seeded. Run `prisma migrate reset` to start over.');
  const pods = [] as number[];
  for (const name of D.podNames) pods.push((await p.pod.create({ data: { name } })).id);
  const emps = [] as number[];
  for (const e of D.employees) emps.push((await p.employee.create({ data: { name: e.name, podId: pods[e.pod], offType: e.offType, offDay: e.offDay, prefOffDay: e.prefOffDay } })).id);
  for (let i = 0; i < pods.length; i++) await p.pod.update({ where: { id: pods[i] }, data: { leadId: emps[i] } });
  const proc = new Map<string, number>();
  for (const name of D.processes) proc.set(name, (await p.process.create({ data: { name } })).id);
  const brands = [] as number[];
  for (const name of D.brandNames) brands.push((await p.brand.create({ data: { name } })).id);
  const bpId = new Map<string, number>();
  for (const s of D.bps) {
    const r = await p.brandProcess.create({ data: { brandId: brands[s.b], processId: proc.get(s.proc)!, policy: s.policy as any, minStaff: s.min,
      dayRules: { create: Object.entries(s.rules).map(([d, r]) => ({ dayOfWeek: +d, isOpen: r.open, minStaff: r.min })) } } });
    bpId.set(`${s.b}|${s.proc}`, r.id);
  }
  for (const a of D.assigns) await p.assignment.create({ data: { employeeId: emps[a.e], brandProcessId: bpId.get(`${a.b}|${a.proc}`)! } });
  for (const u of D.unav) await p.unavailability.create({ data: { employeeId: emps[u.e - 1], startDate: new Date(u.from), endDate: new Date(u.to), type: u.type, status: u.status, reason: u.reason } });
  for (const [date, name] of D.holidays) await p.publicHoliday.create({ data: { date: new Date(date), name } });
  console.log('Seeded', emps.length, 'employees,', brands.length, 'brands,', bpId.size, 'brand-processes.');
}
main().finally(() => p.$disconnect());
