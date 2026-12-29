import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LineChart, Line, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import {
  FlaskConical, FileText, Droplets, History, Bot, Bell, Wrench, Settings,
  ArrowRight, CalendarClock, Wifi, Cloud, Cpu, TrendingUp,
} from 'lucide-react';
import { useAuth } from '../app/auth';
import { useSim } from '../sim/engine';
import { OVERALL_META, PARAM_MAP } from '../sim/params';
import { Card, StatusPill, SimBadge, TankIllustration } from '../components/ui';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const FEATURES = [
  { to: '/test', label: 'Test Water', desc: 'Run a simulated water quality test', icon: FlaskConical, primary: true },
  { to: '/report', label: 'Water Quality Report', desc: 'Latest readings & AI analysis', icon: FileText },
  { to: '/tank', label: 'Tank Monitoring', desc: 'Level, flow & leakage status', icon: Droplets },
  { to: '/history', label: 'Water History', desc: 'Charts of past readings', icon: History },
  { to: '/assistant', label: 'AI Water Assistant', desc: 'Ask questions in Bangla or English', icon: Bot },
  { to: '/alerts', label: 'Notifications', desc: 'Alerts & warnings', icon: Bell },
  { to: '/maintenance', label: 'Tank Maintenance', desc: 'Cleaning & care guide', icon: Wrench },
  { to: '/settings', label: 'Settings', desc: 'Profile & preferences', icon: Settings },
];

export default function Home() {
  const { user } = useAuth();
  const { state, overall, activeAlerts, historyFor } = useSim();
  const [trendParam, setTrendParam] = useState('tds');
  const meta = OVERALL_META[overall];
  const firstName = user?.name?.split(' ')[0] || 'there';
  const dev = state.devices;
  const linkUp = dev.esp32 && dev.wifi && dev.cloud;

  const trendData = useMemo(() => {
    const pts = historyFor(24 * 60 * 60 * 1000);
    const step = Math.max(1, Math.floor(pts.length / 120));
    return pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((pt) => ({
      t: pt.t,
      v: pt.values[trendParam] ?? null,
    }));
  }, [historyFor, trendParam]);

  return (
    <div className="space-y-5 animate-rise">
      {/* header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">
          {greeting()}, {firstName}
        </h1>
        <p className="text-sm text-slate-500 mt-1">Welcome to your Smart Water Home.</p>
      </div>

      {/* status banner */}
      <Card className={`p-4 border ${meta.bg}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`h-3 w-3 rounded-full animate-pulse-soft ${overall === 'normal' ? 'bg-emerald-500' : overall === 'offline' ? 'bg-slate-400' : 'bg-amber-500'}`} />
            <div>
              <p className={`font-bold ${meta.color}`}>{meta.label}</p>
              <p className="text-[11px] text-slate-500">{meta.desc}</p>
            </div>
          </div>
          <StatusPill status={overall} />
        </div>
        {activeAlerts.length > 0 && (
          <Link to="/alerts" className="mt-3 flex items-center gap-2 text-xs font-semibold text-red-600 bg-red-50 rounded-xl px-3 py-2">
            <Bell className="h-3.5 w-3.5" /> {activeAlerts.length} active notification{activeAlerts.length > 1 ? 's' : ''} — tap to review
          </Link>
        )}
      </Card>

      {/* tank overview */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-navy-900">Household Water Tank</h2>
          <SimBadge />
        </div>
        <div className="grid sm:grid-cols-2 gap-4 items-center">
          <TankIllustration levelPercent={state.tank.levelPercent} leakage={state.tank.leakage} compact />
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Tank capacity</span>
              <span className="font-bold text-navy-900">{user?.tankCapacity ?? state.tank.capacityLiters} L</span>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-500">Current level</span>
                <span className="font-bold text-aqua-700">{state.tank.levelPercent}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-aqua-400 to-aqua-600 transition-all duration-700" style={{ width: `${state.tank.levelPercent}%` }} />
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Last water test</span>
              <span className="font-semibold text-navy-900">
                {state.lastTestAt ? new Date(state.lastTestAt).toLocaleDateString() : 'Not tested yet'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`flex items-center gap-1 font-semibold ${linkUp ? 'text-emerald-600' : 'text-red-500'}`}>
                <Cpu className="h-3.5 w-3.5" /> {dev.esp32 ? 'Controller online' : 'Controller offline'}
              </span>
              <span className="text-slate-300">•</span>
              <span className={`flex items-center gap-1 font-semibold ${dev.wifi ? 'text-emerald-600' : 'text-red-500'}`}>
                <Wifi className="h-3.5 w-3.5" /> Wi-Fi {dev.wifi ? 'connected' : 'down'}
              </span>
              <span className="text-slate-300">•</span>
              <span className={`flex items-center gap-1 font-semibold ${dev.cloud ? 'text-emerald-600' : 'text-red-500'}`}>
                <Cloud className="h-3.5 w-3.5" /> Cloud {dev.cloud ? 'synced' : 'failing'}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* feature grid */}
      <div>
        <h2 className="font-bold text-navy-900 mb-3">What would you like to do?</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {FEATURES.map((f) => (
            <Link
              key={f.to}
              to={f.to}
              className={`group rounded-3xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                f.primary
                  ? 'col-span-2 sm:col-span-1 bg-gradient-to-br from-aqua-500 to-navy-700 border-transparent text-white shadow-lg shadow-aqua-500/30'
                  : 'bg-white border-slate-200/80 text-navy-900 hover:border-aqua-300'
              }`}
            >
              <f.icon className={`h-7 w-7 mb-3 ${f.primary ? 'text-white' : 'text-aqua-600'}`} />
              <p className="font-bold text-sm leading-tight">{f.label}</p>
              <p className={`text-[11px] mt-1 leading-snug ${f.primary ? 'text-aqua-100' : 'text-slate-400'}`}>{f.desc}</p>
              {f.primary && (
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold">
                  Start test <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>

      {/* 24h trend */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-navy-900 text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-aqua-600" /> Water Quality Trend</h2>
          <Link to="/history" className="text-[11px] font-bold text-aqua-600 hover:underline">Full history →</Link>
        </div>
        <div className="flex gap-1.5 mb-2">
          {['ph', 'tds', 'turbidity'].map((id) => (
            <button
              key={id}
              onClick={() => setTrendParam(id)}
              className={`text-[11px] font-bold rounded-lg px-2.5 py-1 border transition ${trendParam === id ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-500 border-slate-200'}`}
            >
              {PARAM_MAP[id].name}
            </button>
          ))}
        </div>
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 11 }}
                formatter={(v: any) => [`${v} ${PARAM_MAP[trendParam].unit}`.trim(), PARAM_MAP[trendParam].name]}
                labelFormatter={() => ''}
              />
              <Line type="monotone" dataKey="v" stroke="#0284c7" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[10px] text-slate-400 mt-1">Last 24 hours · {PARAM_MAP[trendParam].name} ({PARAM_MAP[trendParam].unit || 'pH'}) · Simulated</p>
      </Card>

      {/* quick status strip */}
      <Card className="p-4 flex items-center gap-3 text-sm">
        <CalendarClock className="h-5 w-5 text-aqua-600 shrink-0" />
        <p className="text-slate-600">
          {state.lastTestAt
            ? <>Last simulated test: <span className="font-semibold text-navy-900">{new Date(state.lastTestAt).toLocaleString()}</span>. Routine sensors update live.</>
            : 'No test yet — tap <span className="font-semibold text-aqua-700">Test Water</span> to run your first simulated test.'}
        </p>
      </Card>
    </div>
  );
}
