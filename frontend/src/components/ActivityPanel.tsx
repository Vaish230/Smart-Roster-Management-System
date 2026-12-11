import type { Data, Impact } from '../types';
import type { Act } from '../utils/roster';
import { ConflictCard } from './ConflictCard';
export function ActivityPanel({ d, month, impact, log, act }: { d: Data; month: string; impact: Impact | null; log: string[]; act: Act }) {
  return <aside className="thread"><h2>Activity</h2>
    {impact ? <div className="card"><h2>Impact of last change</h2><p><span className="tag e">{impact.created.length} new mandatory conflicts</span> <span className="tag g">{impact.resolved} resolved</span></p>
      {impact.reverted && <p className="tag w">Published roster changed: reverted to DRAFT. Pod leads need to re-approve.</p>}
      {impact.created.slice(0, 6).map((c, i) => <ConflictCard key={i} c={c} d={d} month={month} act={act} suggest />)}</div>
      : <p className="mut">Changes you make show their impact here.</p>}
    <h3>Recent changes</h3>{log.length ? log.map((l, i) => <div key={i} className="mut">{l}</div>) : <span className="mut">No changes yet.</span>}</aside>;
}
