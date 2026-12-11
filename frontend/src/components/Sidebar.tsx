import type { Data } from '../types';
import { empsOfBp } from '../utils/roster';
export const TABS: [string, string][] = [['dash', 'Dashboard'], ['roster', 'All rosters'], ['conf', 'Conflict board'], ['av', 'Availability'], ['setup', 'Setup']];
interface Props { d: Data; tab: string; view: string; sel: number; go: (t: string, v?: string, s?: number) => void }
export function Sidebar({ d, tab, view, sel, go }: Props) {
  const errs = d.roster.conflicts.filter(c => c.sev === 'ERROR'), be: Record<number, number> = {}, pe: Record<number, number> = {};
  errs.forEach(c => { if (c.bp) { const b = d.bps.find(x => x.id === c.bp); if (b) be[b.brandId] = (be[b.brandId] ?? 0) + 1;
    empsOfBp(d, c.bp).forEach(e => { const p = d.emps.find(x => x.id === e)?.podId; if (p) pe[p] = (pe[p] ?? 0) + 1; }); } });
  const item = (on: boolean, label: string, fn: () => void, n?: number) => <a key={label} className={on ? 'on' : ''} onClick={fn}><span>{label}</span>{n ? <span className="bdg">{n}</span> : null}</a>;
  const r = (v: string, s: number) => tab === 'roster' && view === v && sel === s;
  return <aside className="side"><div style={{ padding: '0 16px', fontWeight: 600, fontSize: 16 }}>Datastraw Ops</div><div style={{ padding: '0 16px' }} className="mut">Roster workspace</div>
    <h4>Workspace</h4>{TABS.map(([k, l]) => item(tab === k, l, () => go(k, k === 'roster' ? 'company' : undefined), k === 'conf' ? errs.length : undefined))}
    <h4>Pods</h4>{d.pods.map(p => item(r('pod', p.id), '# ' + p.name.toLowerCase(), () => go('roster', 'pod', p.id), pe[p.id]))}
    <h4>Brands</h4>{d.brands.map(b => item(r('brand', b.id), '# ' + b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), () => go('roster', 'brand', b.id), be[b.id]))}
    <h4>Processes</h4>{d.procs.map(p => item(r('process', p.id), '# ' + p.name.toLowerCase(), () => go('roster', 'process', p.id)))}</aside>;
}
