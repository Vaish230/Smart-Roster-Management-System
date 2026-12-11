import { generate, suggest } from '../scheduling/engine.ts';
import { loadEngineInput, podMap } from '../models/engineInput.model.ts';
import { RosterModel, AuditModel } from '../models/roster.model.ts';
import { withImpact } from './impact.service.ts';
export const RosterService = {
  async get(month: string) {
    const inp = await loadEngineInput(month), r = generate(inp), row = await RosterModel.find(month);
    const errors = r.conflicts.filter(c => c.sev === 'ERROR').length;
    return { month, rosterStatus: row?.status ?? 'DRAFT', ...r, overrides: inp.overrides, summary: { errors, warnings: r.conflicts.length - errors } };
  },
  setOverride: (month: string, b: { employeeId: number; date: Date; mode: 'WORK' | 'OFF' | null }) =>
    withImpact(month, 'manual override', () => RosterModel.setOverride(month, b.employeeId, b.date, b.mode)),
  async suggestions(month: string, bp: number, date: string) {
    const inp = await loadEngineInput(month);
    return suggest(generate(inp), inp, bp, date, await podMap()); // manager confirms by creating a dated cover assignment
  },
  async publish(month: string) {
    const r = generate(await loadEngineInput(month)), errors = r.conflicts.filter(c => c.sev === 'ERROR');
    if (errors.length) return { ok: false as const, count: errors.length, conflicts: errors.slice(0, 50) };
    await RosterModel.publish(month, { conflicts: r.conflicts });
    await AuditModel.log('publish', { month });
    return { ok: true as const, month, status: 'PUBLISHED' };
  },
};
