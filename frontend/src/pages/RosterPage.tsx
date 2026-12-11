import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';
import { Grid } from '../components/Grid';

export function RosterView({ d, month, act, view, setView, sel, setSel }: { d: Data; month: string; act: Act; view: string; setView: (v: string) => void; sel: number; setSel: (n: number) => void }) {
  const opts: { id: number; label: string }[] =
    view === 'pod' ? d.pods.map(p => ({ id: p.id, label: p.name })) :
    view === 'brand' ? d.brands.map(b => ({ id: b.id, label: b.name })) :
    view === 'process' ? d.procs.map(p => ({ id: p.id, label: p.name })) :
    view === 'employee' ? d.emps.map(e => ({ id: e.id, label: e.name })) : [];
  const cur = opts.find(o => o.id === sel)?.id ?? opts[0]?.id ?? 0;
  const active = d.emps.filter(e => e.active).map(e => e.id);
  const bpsFor = view === 'brand' ? d.bps.filter(b => b.brandId === cur) : view === 'process' ? d.bps.filter(b => b.processId === cur) : [];
  const ids = bpsFor.map(b => b.id), people = [...new Set(ids.flatMap(i => empsOfBp(d, i)))];
  let body;
  if (view === 'company') body = <Grid d={d} month={month} emps={active} bps={[]} act={act} />;
  else if (view === 'pod') body = <Grid d={d} month={month} emps={active.filter(e => d.emps.find(x => x.id === e)?.podId === cur)} bps={[]} act={act} />;
  else if (view === 'employee') {
    const e = d.emps.find(x => x.id === cur);
    body = e && <><p>{e.name}. Assigned: {d.asg.filter(a => a.employeeId === e.id).map(a => bpLabel(d, a.brandProcessId)).join(', ') || 'none'}.</p>
      <table className="t"><thead><tr><th>Date</th><th>Status</th><th>Brand / process</th></tr></thead><tbody>
        {d.roster.days.map(x => { const s = d.roster.status[e.id]?.[x]; return <tr key={x}><td>{x} {DAYN[dow(x)]}</td><td><span className={`tag c${s?.s}`}>{LBL[s?.s ?? 'X']}</span></td><td>{s?.bps.map(b => bpLabel(d, b)).join(', ')}</td></tr>; })}</tbody></table></>;
  } else body = <>
    <Grid d={d} month={month} emps={people} bps={ids} act={act} />
    {view === 'brand' && <table className="t"><tbody>{bpsFor.map(b => <tr key={b.id}><td>{d.procs.find(p => p.id === b.processId)?.name}</td><td>{POL[b.policy]}, min {b.minStaff}</td><td>{empsOfBp(d, b.id).map(e => nameOf(d, e)).join(', ') || 'no one assigned'}</td></tr>)}</tbody></table>}</>;
  return <><div className="card row">
    {['company', 'pod', 'brand', 'process', 'employee'].map(v => <button key={v} className={v === view ? 'on' : ''} onClick={() => { setView(v); setSel(0); }}>{v[0].toUpperCase() + v.slice(1)}</button>)}
    {opts.length > 0 && <select value={cur} onChange={e => setSel(+e.target.value)}>{opts.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select>}</div>
    <div className="card">{body}</div></>;
}
