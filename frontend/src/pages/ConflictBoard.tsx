import { useState } from 'react';
import { api } from '../api/client';
import type { Data, Conflict } from '../types';
import { DAYN, LBL, POL, dow, D10, nameOf, bpLabel, empsOfBp, type Act } from '../utils/roster';
import { ConflictCard } from '../components/ConflictCard';

export function Board({ d, month, act }: { d: Data; month: string; act: Act }) {
  const cs = d.roster.conflicts, by = (f: (c: Conflict) => boolean) => cs.filter(f).sort((a, b) => a.date.localeCompare(b.date));
  const cols: [string, Conflict[], boolean][] = [
    ['Coverage gap: nobody working', by(c => c.type === 'COVERAGE_GAP'), true],
    ['Understaffed or invalid', by(c => c.sev === 'ERROR' && c.type !== 'COVERAGE_GAP'), true],
    ['Warnings and preferences', by(c => c.sev === 'WARNING'), false]];
  return <div className="board">{cols.map(([t, l, sg]) => <div className="col" key={t}><h3>{t} <span className="tag">{l.length}</span></h3>
    {l.slice(0, 25).map((c, i) => <ConflictCard key={i} c={c} d={d} month={month} act={act} suggest={sg} />)}{l.length > 25 && <p className="mut">{l.length - 25} more</p>}</div>)}</div>;
}
