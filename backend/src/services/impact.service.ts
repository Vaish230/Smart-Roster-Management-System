import { generate, diff } from '../scheduling/engine.ts';
import { loadEngineInput } from '../models/engineInput.model.ts';
import { RosterModel, AuditModel } from '../models/roster.model.ts';
// Runs a change, re-validates the month, and reports new/resolved mandatory conflicts.
// A published roster that changes reverts to DRAFT (it needs re-approval).
export async function withImpact<T>(month: string, action: string, fn: () => Promise<T>) {
  const before = generate(await loadEngineInput(month));
  const result = await fn();
  const after = generate(await loadEngineInput(month)), impact = diff(before.conflicts, after.conflicts);
  const reverted = (await RosterModel.find(month))?.status === 'PUBLISHED';
  if (reverted) await RosterModel.revertToDraft(month);
  await AuditModel.log(action, { month, created: impact.created.length, resolved: impact.resolved, reverted });
  return { result, impact: { ...impact, reverted } };
}
