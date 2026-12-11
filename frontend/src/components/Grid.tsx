import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';

export function Grid({ d, month, emps, bps, act }: { d: Data; month: string; emps: number[]; bps: number[]; act: Act }) {
  const r = d.roster, hol = new Set(d.hols.map(h => D10(h.date)));
  const click = (e: number, date: string) => {
    const cur = r.overrides[`${e}|${date}`];
    act(api.put(`/rosters/${month}/overrides`, { employeeId: e, date, mode: !cur ? 'WORK' : cur === 'W' ? 'OFF' : null }));
  };
  return (<>
    <div className="sc"><table className="g"><thead><tr><th className="s" />
      {r.days.map(x => <th key={x} className={hol.has(x) ? 'hd' : dow(x) === 0 ? 'sun' : ''}>{+x.slice(8)}<br /><small>{DAYN[dow(x)][0]}</small></th>)}</tr></thead>
      <tbody>
        {bps.map(b => <tr key={'b' + b}><th className="s">{bpLabel(d, b)} <small>have/need</small></th>
          {r.days.map(x => { const c = r.coverage[`${b}|${x}`]; return c?.open ? <td key={x} className={c.working < c.required ? 'bad' : 'ok'}>{c.working}/{c.required}</td> : <td key={x} className="cl">-</td>; })}</tr>)}
        {emps.map(e => <tr key={e}><th className="s">{nameOf(d, e)}{d.pods.some(p => p.leadId === e) && <small> (lead)</small>}</th>
          {r.days.map(x => { const s = r.status[e]?.[x]; return <td key={x} className={`c${s?.s} ${r.overrides[`${e}|${x}`] ? 'ov' : ''}`} title={`${LBL[s?.s ?? 'X']}${s?.bps.length ? ': ' + s.bps.map(b => bpLabel(d, b)).join(', ') : ''}`} onClick={() => click(e, x)}>{s?.s === 'X' ? '' : s?.s}</td>; })}</tr>)}
      </tbody></table></div>
    <p className="mut">W working, O weekly off, L leave, C comp-off, H holiday. Click a cell to override: work, then off, then clear.</p></>);
}
