import { prisma } from '../config/prisma.ts';
export const RosterModel = {
  find: (month: string) => prisma.roster.findUnique({ where: { month } }),
  publish: (month: string, snapshot: object) => {
    const data = { status: 'PUBLISHED' as const, publishedAt: new Date(), snapshot: snapshot as any };
    return prisma.roster.upsert({ where: { month }, update: data, create: { month, ...data } });
  },
  revertToDraft: (month: string) => prisma.roster.update({ where: { month }, data: { status: 'DRAFT', publishedAt: null } }),
  async setOverride(month: string, employeeId: number, date: Date, mode: 'WORK' | 'OFF' | null) {
    if (!mode) return void (await prisma.rosterOverride.deleteMany({ where: { employeeId, date } }));
    await prisma.rosterOverride.upsert({ where: { employeeId_date: { employeeId, date } }, update: { mode, month }, create: { employeeId, date, mode, month } });
  },
};
export const AuditModel = {
  log: (action: string, detail: object) => prisma.auditLog.create({ data: { action, detail: detail as any } }),
  recent: () => prisma.auditLog.findMany({ orderBy: { id: 'desc' }, take: 50 }),
};
