import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';

export function Dashboard({ d, month, setMonth, act }: { d: Data; month: string; setMonth: (m: string) => void; act: Act }) {
  const r = d.roster, open = Object.values(r.coverage).filter(c => c.open), ok = open.filter(c => c.working >= c.required).length, pct = open.length ? Math.round(100 * ok / open.length) : 100;
  const single = d.brands.filter(b => new Set(d.bps.filter(x => x.brandId === b.id).flatMap(x => empsOfBp(d, x.id))).size <= 1).length;
  return <><div className="card row"><b>Month</b><input type="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
    <span className={`tag ${r.rosterStatus === 'PUBLISHED' ? 'g' : ''}`}>{r.rosterStatus}</span>
    <button className="pri" disabled={r.summary.errors > 0} onClick={() => act(api.post(`/rosters/${month}/publish`, {}))}>Publish roster</button>
    {r.summary.errors > 0 && <span className="mut">Publishing is blocked while {r.summary.errors} mandatory conflicts remain.</span>}</div>
    <div className="card stats">
      <div className="stat"><b>{d.emps.filter(e => e.active).length}</b><span>employees in {d.pods.length} pods</span></div>
      <div className="stat"><b>{d.brands.length}</b><span>brands ({single} single, {d.brands.length - single} multi)</span></div>
      <div className="stat"><b>{d.bps.length}</b><span>brand-process rules</span></div>
      <div className="stat"><b style={{ color: 'var(--bad)' }}>{r.summary.errors}</b><span>mandatory conflicts</span></div>
      <div className="stat"><b style={{ color: 'var(--warn)' }}>{r.summary.warnings}</b><span>warnings</span></div></div>
    <div className="card"><h2>Coverage health</h2><div className="bar"><i style={{ width: pct + '%' }} /></div><p>{pct}% of required brand-process days are fully covered ({ok} of {open.length}).</p></div></>;
}
