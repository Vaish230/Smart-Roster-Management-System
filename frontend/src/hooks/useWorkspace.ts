import { useCallback, useEffect, useState } from 'react';
import { load } from '../api/data';
import type { Data, Impact } from '../types';
import type { Act } from '../utils/roster';
// Controller-style hook: owns server data, the selected month, and the change/impact flow.
export function useWorkspace() {
  const [month, setMonth] = useState('2026-12'), [d, setD] = useState<Data | null>(null), [err, setErr] = useState('');
  const [impact, setImpact] = useState<Impact | null>(null), [log, setLog] = useState<string[]>([]);
  const reload = useCallback(() => load(month).then(setD).catch(e => setErr(e.message)), [month]);
  useEffect(() => { reload(); }, [reload]);
  const act: Act = async p => {
    try {
      const r = (await p) as { impact?: Impact } | undefined;
      setErr('');
      if (r?.impact) { setImpact(r.impact); setLog(l => [new Date().toLocaleTimeString() + ' change applied', ...l].slice(0, 10)); }
      await reload();
    } catch (e) { setErr((e as Error).message); }
  };
  return { month, setMonth, d, err, impact, log, act };
}
