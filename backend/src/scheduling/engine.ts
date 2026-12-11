// Pure, deterministic scheduling engine. No I/O: same input gives the same roster.
export type Rule = { open?: boolean; min?: number };
export type Policy = 'ALL_DAYS' | 'EXCL_HOLIDAYS' | 'EXCL_SUNDAYS_HOLIDAYS';
export type Status = 'W' | 'O' | 'L' | 'C' | 'H' | 'X';
export interface EngineInput {
  month: string; // YYYY-MM
  emps: { id: number; name: string; active: boolean; offType: 'FIXED' | 'FLEXIBLE'; offDay: number; prefOffDay: number }[];
  bps: { id: number; label: string; policy: Policy; minStaff: number; rules: Record<number, Rule> }[];
  assigns: { emp: number; bp: number; from?: string | null; to?: string | null }[];
  unav: { emp: number; from: string; to: string; type: string; status: string }[];
  holidays: string[];
  overrides: Record<string, 'W' | 'O'>; // key "empId|date"
}
export interface Conflict { type: string; sev: 'ERROR' | 'WARNING'; date: string; bp?: number; emp?: number; required?: number; working?: number; message: string }
export interface Result {
  days: string[];
  status: Record<number, Record<string, { s: Status; bps: number[] }>>;
  coverage: Record<string, { open: boolean; required: number; working: number }>; // key "bpId|date"
  conflicts: Conflict[];
}
const DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LBL: Record<Status, string> = { W: 'working', O: 'weekly off', L: 'leave', C: 'comp-off', H: 'public holiday', X: 'no demand' };
const pad = (n: number) => String(n).padStart(2, '0');
export const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay();
export const daysOf = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  const n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${y}-${pad(mo)}-${pad(i + 1)}`);
};
const monday = (d: string) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };

export function generate(inp: EngineInput): Result {
  const days = daysOf(inp.month), hol = new Set(inp.holidays);
  const emps = inp.emps.filter(e => e.active), act = new Set(emps.map(e => e.id));
  const name = new Map(inp.emps.map(e => [e.id, e.name]));
  const asg = (bp: number, d: string) => inp.assigns.filter(a => a.bp === bp && act.has(a.emp) && (!a.from || a.from <= d) && (!a.to || a.to >= d));
  // Precedence: weekday override > holiday policy > default minStaff.
  const rule = (b: EngineInput['bps'][number], d: string) => {
    const w = dow(d), r = b.rules[w];
    let open = b.policy === 'ALL_DAYS' || (b.policy === 'EXCL_HOLIDAYS' ? !hol.has(d) : !hol.has(d) && w !== 0), min = b.minStaff;
    if (r) { if (r.open !== undefined) open = r.open; if (r.min !== undefined) min = r.min; }
    return { open, min: open ? min : 0 };
  };
  // Approved leave/comp-off blocks; pending only warns.
  const blk: Record<number, Record<string, Status>> = {}, pend: Record<number, Record<string, boolean>> = {};
  for (const u of inp.unav) for (const d of days) if (d >= u.from && d <= u.to) {
    if (u.status === 'APPROVED') (blk[u.emp] ??= {})[d] = u.type === 'COMP_OFF' ? 'C' : 'L';
    else if (u.status === 'PENDING') (pend[u.emp] ??= {})[d] = true;
  }
  const off: Record<number, Record<string, boolean>> = {}, placed = new Set<string>();
  for (const e of emps) { off[e.id] = {}; for (const d of days) if ((e.offType === 'FIXED' && dow(d) === e.offDay) || inp.overrides[`${e.id}|${d}`] === 'O') off[e.id][d] = true; }
  const out = (e: number, d: string) => !!(blk[e]?.[d] || off[e][d]);
  const peers = (e: { id: number }) => {
    const assignedBps = [
      ...new Set(
        inp.assigns
          .filter(a => a.emp === e.id)
          .map(a => a.bp)
      )
    ];

    return assignedBps.reduce((total, bpId) => {
      const uniqueEmployees = new Set(
        inp.assigns
          .filter(a => a.bp === bpId)
          .map(a => a.emp)
      );

      return total + uniqueEmployees.size;
    }, 0);
  }; const weeks: Record<string, string[]> = {};
  for (const d of days) (weeks[monday(d)] ??= []).push(d);
  // Place one flexible weekly off per full week; scarcest employees first, least coverage loss wins, preferred day breaks ties.
  const flex = emps.filter(e => e.offType === 'FLEXIBLE').sort((a, b) => peers(a) - peers(b) || a.id - b.id);
  for (const e of flex) for (const wk of Object.values(weeks)) {
    if (wk.length < 5 || wk.some(d => off[e.id][d])) continue;
    let best: { d: string; c: number } | null = null;
    for (const d of wk) {
      if (blk[e.id]?.[d]) continue;
      let c = 0;
      for (const b of inp.bps) {
        const as = asg(b.id, d); if (!as.some(a => a.emp === e.id)) continue;
        const r = rule(b, d); if (!r.open) continue;
        const o = new Set(
          as
            .filter(a => a.emp !== e.id && !out(a.emp, d))
            .map(a => a.emp)
        ).size;
        c += Math.max(0, r.min - o) * 10 + (o === r.min ? 0.5 : 0);
      }
      if (dow(d) === e.prefOffDay) c -= 0.3;
      if (!best || c < best.c) best = { d, c };
    }
    if (best) { off[e.id][best.d] = true; placed.add(`${e.id}|${best.d}`); }
  }
  const status: Result['status'] = {};
  for (const e of emps) {
    status[e.id] = {}; for (const d of days) {
      const mine = inp.bps.filter(b => asg(b.id, d).some(a => a.emp === e.id) && rule(b, d).open).map(b => b.id);
      const lc = blk[e.id]?.[d], ov = inp.overrides[`${e.id}|${d}`];
      const s: Status = ov === 'W' ? 'W' : lc ? lc : off[e.id][d] ? 'O' : mine.length ? 'W' : hol.has(d) ? 'H' : 'X';
      status[e.id][d] = { s, bps: s === 'W' ? mine : [] };
    }
  }
  const coverage: Result['coverage'] = {}, conflicts: Conflict[] = [];
  for (const b of inp.bps) for (const d of days) {
    const r = rule(b, d);
    if (!r.open) { coverage[`${b.id}|${d}`] = { open: false, required: 0, working: 0 }; continue; }
    const as = [...new Set(
      asg(b.id, d).map(a => a.emp)
    )];

    const n = as.filter(
      x => status[x][d].s === 'W'
    ).length;
    coverage[`${b.id}|${d}`] = { open: true, required: r.min, working: n };
    if (n < r.min) {
      const why = as.filter(x => status[x][d].s !== 'W').map(x => `${name.get(x)}: ${LBL[status[x][d].s]}`).join('; ') || 'no employee assigned';
      conflicts.push({ type: n ? 'INSUFFICIENT_STAFF' : 'COVERAGE_GAP', sev: 'ERROR', date: d, bp: b.id, required: r.min, working: n, message: `${b.label} needs ${r.min} on ${d} (${DAYN[dow(d)]}) and has ${n}. Unavailable: ${why}.` });
    }
  }
  for (const e of emps) for (const d of days) {
    const k = `${e.id}|${d}`, s = status[e.id][d].s, ov = inp.overrides[k];
    if (ov === 'W' && blk[e.id]?.[d]) conflicts.push({ type: 'LEAVE_CONFLICT', sev: 'ERROR', date: d, emp: e.id, message: `${e.name} is scheduled on ${d} despite approved ${LBL[blk[e.id][d]]}.` });
    if (ov === 'W' && e.offType === 'FIXED' && dow(d) === e.offDay) conflicts.push({ type: 'WEEKLY_OFF_CONFLICT', sev: 'WARNING', date: d, emp: e.id, message: `${e.name} is scheduled on a fixed weekly off (${d}). Manager override.` });
    if (pend[e.id]?.[d] && s === 'W') conflicts.push({ type: 'PENDING_LEAVE', sev: 'WARNING', date: d, emp: e.id, message: `${e.name} has pending leave on ${d} but is rostered to work.` });
    if (placed.has(k) && dow(d) !== e.prefOffDay) conflicts.push({ type: 'PREFERENCE_VIOLATION', sev: 'WARNING', date: d, emp: e.id, message: `${e.name} prefers ${DAYN[e.prefOffDay]} off; weekly off placed on ${DAYN[dow(d)]} ${d} to protect coverage.` });
  }
  return { days, status, coverage, conflicts };
}
export const key = (c: Conflict) => [c.type, c.date, c.bp, c.emp].join('|');
export function diff(before: Conflict[], after: Conflict[]) {
  const err = (l: Conflict[]) => l.filter(c => c.sev === 'ERROR'), b = new Set(err(before).map(key)), a = new Set(err(after).map(key));
  return { created: err(after).filter(c => !b.has(key(c))), resolved: [...b].filter(k => !a.has(k)).length };
}
// Cover candidates are only suggested; a manager must confirm (creates a dated Assignment).
export function suggest(r: Result, inp: EngineInput, bp: number, date: string, podOf: Map<number, number>) {
  const activeAssignments = inp.assigns.filter(a =>
    a.bp === bp &&
    (!a.from || a.from <= date) &&
    (!a.to || a.to >= date) &&
    inp.emps.some(e => e.id === a.emp && e.active)
  );

  const pods = new Set(
    activeAssignments.map(a => podOf.get(a.emp))
  );

  return inp.emps.filter(e => {
    const alreadyAssigned = inp.assigns.some(a =>
      a.emp === e.id &&
      a.bp === bp &&
      (!a.from || a.from <= date) &&
      (!a.to || a.to >= date)
    );

    return (
      e.active &&
      !alreadyAssigned &&
      ['W', 'X'].includes(r.status[e.id][date].s)
    );
  })
}
