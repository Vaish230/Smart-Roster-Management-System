import type { Data } from '../types';
export const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LBL: Record<string, string> = { W: 'Working', O: 'Weekly off', L: 'Leave', C: 'Comp-off', H: 'Public holiday', X: 'No demand' };
export const POL: Record<string, string> = { ALL_DAYS: 'Operates 365 days', EXCL_HOLIDAYS: 'Daily except public holidays', EXCL_SUNDAYS_HOLIDAYS: 'Closed Sundays and holidays' };
export type Act = (p: Promise<unknown>) => void;
export const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
export const D10 = (s: string) => s.slice(0, 10);
export const nameOf = (d: Data, id: number) => d.emps.find(e => e.id === id)?.name ?? '?';
export const bpLabel = (d: Data, id: number) => {
  const b = d.bps.find(x => x.id === id);
  return b ? `${d.brands.find(x => x.id === b.brandId)?.name} / ${d.procs.find(x => x.id === b.processId)?.name}` : '?';
};
export const empsOfBp = (d: Data, id: number) => [...new Set(d.asg.filter(a => a.brandProcessId === id).map(a => a.employeeId))];
