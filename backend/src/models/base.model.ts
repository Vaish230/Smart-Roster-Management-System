// Generic data-access for a Prisma delegate. Models never contain business rules.
type Delegate = { findMany: (a?: any) => Promise<any[]>; create: (a: any) => Promise<any>; update: (a: any) => Promise<any>; delete: (a: any) => Promise<any> };
export const createModel = (d: Delegate) => ({
  list: () => d.findMany({ orderBy: { id: 'asc' } }),
  create: (data: object) => d.create({ data }),
  update: (id: number, data: object) => d.update({ where: { id }, data }),
  remove: (id: number) => d.delete({ where: { id } }),
});
export type Model = ReturnType<typeof createModel>;
