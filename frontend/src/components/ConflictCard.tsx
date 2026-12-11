import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';

export function ConflictCard({ c, d, month, act, suggest }: { c: Conflict; d: Data; month: string; act: Act; suggest: boolean }) {
  const [s, setS] = useState<{ emp: number; name: string; free: boolean }[] | null>(null);
  const find = async () => setS(await api.get(`/rosters/${month}/suggestions?bp=${c.bp}&date=${c.date}`));
  const cover = (e: number) => act(api.post(`/assignments?month=${month}`, { employeeId: e, brandProcessId: c.bp, startDate: c.date, endDate: c.date, isCover: true }));
  return <div className={`cf ${c.sev === 'WARNING' ? 'w' : ''}`}><span className={`tag ${c.sev === 'ERROR' ? 'e' : 'w'}`}>{c.type}</span> {c.message}
    {suggest && c.bp && <div className="row" style={{ marginTop: 6 }}>
      {!s && <button onClick={find}>Find cover</button>}
      {s && !s.length && <span className="mut">No free employee found. Escalate to the operations manager.</span>}
      {s?.map(x => <button key={x.emp} onClick={() => cover(x.emp)}>{x.name} ({x.free ? 'free' : 'already working'})</button>)}</div>}</div>;
}
