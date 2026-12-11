import { useEffect, useState } from 'react';
import { useWorkspace } from './hooks/useWorkspace';
import { Sidebar, TABS } from './components/Sidebar';
import { ActivityPanel } from './components/ActivityPanel';
import { Dashboard } from './pages/Dashboard';
import { RosterView } from './pages/RosterPage';
import { Board } from './pages/ConflictBoard';
import { Availability } from './pages/Availability';
import { Setup } from './pages/Setup';

export default function App() {
  const { month, setMonth, d, err, impact, log, act } = useWorkspace();
  const [tab, setTab] = useState('dash'), [view, setView] = useState('company'), [sel, setSel] = useState(0);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('roster-theme', dark ? 'dark' : 'light'); }, [dark]);
  const go = (t: string, v?: string, s = 0) => { setTab(t); if (v) { setView(v); setSel(s); } };
  if (!d) return <div className="main">{err ? <div className="err">{err}. Is the API running?</div> : 'Loading...'}</div>;
  return <div id="shell">
    <Sidebar d={d} tab={tab} view={view} sel={sel} go={go} />
    <section className="pane"><div className="top"><b>{TABS.find(t => t[0] === tab)?.[1]}</b><span className="mut">{month}</span>
      <span className={`tag ${d.roster.rosterStatus === 'PUBLISHED' ? 'g' : ''}`}>{d.roster.rosterStatus}</span>
      <button style={{ marginLeft: 'auto' }} onClick={() => setDark(!dark)}>{dark ? 'Light mode' : 'Dark mode'}</button></div>
      <div className="main">{err && <div className="err">{err}</div>}
        {tab === 'dash' && <Dashboard d={d} month={month} setMonth={setMonth} act={act} />}
        {tab === 'roster' && <RosterView d={d} month={month} act={act} view={view} setView={setView} sel={sel} setSel={setSel} />}
        {tab === 'conf' && <Board d={d} month={month} act={act} />}
        {tab === 'av' && <Availability d={d} month={month} act={act} />}
        {tab === 'setup' && <Setup d={d} month={month} act={act} />}</div></section>
    <ActivityPanel d={d} month={month} impact={impact} log={log} act={act} />
  </div>;
}
