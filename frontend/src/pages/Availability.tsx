import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';

export function Availability({ d, month, act }: { d: Data; month: string; act: Act }) {
  const [f, setF] = useState({ employeeId: d.emps[0]?.id ?? 0, startDate: month + '-14', endDate: month + '-14', type: 'LEAVE', status: 'APPROVED', reason: '' });
  const [h, setH] = useState({ date: '', name: '' });
  const q = `?month=${month}`;
  return <><div className="card"><h2>Record unavailability</h2><div className="row">
    <select value={f.employeeId} onChange={e => setF({ ...f, employeeId: +e.target.value })}>{d.emps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
    <input type="date" value={f.startDate} onChange={e => setF({ ...f, startDate: e.target.value })} /><input type="date" value={f.endDate} onChange={e => setF({ ...f, endDate: e.target.value })} />
    <select value={f.type} onChange={e => setF({ ...f, type: e.target.value })}><option value="LEAVE">Leave</option><option value="COMP_OFF">Comp-off</option></select>
    <select value={f.status} onChange={e => setF({ ...f, status: e.target.value })}><option>APPROVED</option><option>PENDING</option></select>
    <input placeholder="Reason" value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} />
    <button className="pri" onClick={() => act(api.post('/unavailability' + q, { ...f, reason: f.reason || undefined }))}>Add and check impact</button></div>
    <p className="mut">Only approved records block allocation. Pending ones raise a warning.</p></div>
    <div className="card"><h2>Records</h2><table className="t"><tbody>{d.unav.map(u => <tr key={u.id}><td>{nameOf(d, u.employeeId)}</td><td>{D10(u.startDate)} to {D10(u.endDate)}</td><td>{u.type}</td>
      <td><span className={`tag ${u.status === 'PENDING' ? 'w' : 'g'}`}>{u.status}</span> {u.reason}</td>
      <td>{u.status === 'PENDING' && <button onClick={() => act(api.put(`/unavailability/${u.id}${q}`, { status: 'APPROVED' }))}>Approve</button>} <button onClick={() => act(api.del(`/unavailability/${u.id}${q}`))}>Remove</button></td></tr>)}</tbody></table></div>
    <div className="card"><h2>Public holidays</h2><p>{d.hols.map(x => `${D10(x.date)} ${x.name}`).join(', ')}</p><div className="row">
      <input type="date" value={h.date} onChange={e => setH({ ...h, date: e.target.value })} /><input placeholder="Holiday name" value={h.name} onChange={e => setH({ ...h, name: e.target.value })} />
      <button onClick={() => h.date && h.name && act(api.post('/holidays' + q, h))}>Add holiday</button></div></div></>;
}
