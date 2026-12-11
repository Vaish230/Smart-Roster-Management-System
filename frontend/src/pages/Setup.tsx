import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';

export function Setup({ d, month, act }: { d: Data; month: string; act: Act }) {
  const q = `?month=${month}`, [ne, setNe] = useState({ name: '', podId: d.pods[0]?.id ?? 0 });
  const [nb, setNb] = useState({ brand: '', processId: d.procs[0]?.id ?? 0, policy: 'EXCL_SUNDAYS_HOLIDAYS', employeeId: d.emps[0]?.id ?? 0 });
  const upE = (id: number, p: object) => act(api.put(`/employees/${id}${q}`, p));
  const upB = (id: number, p: object) => act(api.put(`/brand-processes/${id}${q}`, p));
  const dayOpts = DAYN.map((x, i) => <option key={i} value={i}>{x}</option>);
  const addBrand = () => act((async () => {
    const name = nb.brand.trim(); if (!name) return;
    const brand = d.brands.find(b => b.name.toLowerCase() === name.toLowerCase()) ?? (await api.post('/brands' + q, { name })).result;
    const bp = d.bps.find(b => b.brandId === brand.id && b.processId === nb.processId) ?? (await api.post('/brand-processes' + q, { brandId: brand.id, processId: nb.processId, policy: nb.policy })).result;
    return api.post('/assignments' + q, { employeeId: nb.employeeId, brandProcessId: bp.id });
  })());
  return <><div className="card"><h2>Employees</h2><div className="sc"><table className="t"><thead><tr><th>Name</th><th>Pod</th><th>Weekly off</th><th>Day</th><th>Preferred off</th><th>Active</th></tr></thead><tbody>
    {d.emps.map(e => <tr key={e.id}><td>{e.name}</td>
      <td><select value={e.podId} onChange={x => upE(e.id, { podId: +x.target.value })}>{d.pods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></td>
      <td><select value={e.offType} onChange={x => upE(e.id, { offType: x.target.value })}><option value="FLEXIBLE">Flexible (engine places)</option><option value="FIXED">Fixed</option></select></td>
      <td><select value={e.offDay} onChange={x => upE(e.id, { offDay: +x.target.value })}>{dayOpts}</select></td>
      <td><select value={e.prefOffDay} onChange={x => upE(e.id, { prefOffDay: +x.target.value })}>{dayOpts}</select></td>
      <td><input type="checkbox" checked={e.active} onChange={x => upE(e.id, { active: x.target.checked })} /></td></tr>)}</tbody></table></div>
    <div className="row" style={{ marginTop: 8 }}><input placeholder="New employee name" value={ne.name} onChange={e => setNe({ ...ne, name: e.target.value })} />
      <select value={ne.podId} onChange={e => setNe({ ...ne, podId: +e.target.value })}>{d.pods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <button onClick={() => ne.name.trim() && act(api.post('/employees' + q, ne))}>Add employee</button></div></div>
    <div className="card"><h2>Brand-process rules and assignments</h2><div className="sc"><table className="t"><thead><tr><th>Brand / process</th><th>Operating rule</th><th>Min staff</th><th>Assigned</th></tr></thead><tbody>
      {d.bps.map(b => <tr key={b.id}><td>{bpLabel(d, b.id)}</td>
        <td><select value={b.policy} onChange={x => upB(b.id, { policy: x.target.value })}>{Object.entries(POL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
        <td><input type="number" min={0} style={{ width: 60 }} defaultValue={b.minStaff} onBlur={x => +x.target.value !== b.minStaff && upB(b.id, { minStaff: +x.target.value })} /></td>
        <td>{d.asg.filter(a => a.brandProcessId === b.id).map(a => <span key={a.id} className="tag">{nameOf(d, a.employeeId)}{a.isCover && a.startDate ? ` (cover ${D10(a.startDate)})` : ''} <a href="#x" onClick={ev => { ev.preventDefault(); act(api.del(`/assignments/${a.id}${q}`)); }}>x</a></span>)}{' '}
          <select value="" onChange={x => x.target.value && act(api.post('/assignments' + q, { employeeId: +x.target.value, brandProcessId: b.id }))}><option value="">+ assign</option>{d.emps.filter(e => e.active).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></td></tr>)}</tbody></table></div>
      <h3>Add brand or process</h3><div className="row"><input placeholder="Brand name (new or existing)" value={nb.brand} onChange={e => setNb({ ...nb, brand: e.target.value })} />
        <select value={nb.processId} onChange={e => setNb({ ...nb, processId: +e.target.value })}>{d.procs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select value={nb.policy} onChange={e => setNb({ ...nb, policy: e.target.value })}>{Object.entries(POL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={nb.employeeId} onChange={e => setNb({ ...nb, employeeId: +e.target.value })}>{d.emps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
        <button onClick={addBrand}>Add</button></div></div></>;
}
