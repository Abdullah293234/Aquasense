import { useState } from 'react';
import { useAuth } from '../app/auth';
import { useSim } from '../sim/engine';
import { OVERALL_META, PARAM_MAP } from '../sim/params';
import { generateWaterSummary } from '../sim/ai';
import { Card, StatusPill, SimBadge } from '../components/ui';
import { ChevronDown, FileText, FlaskConical, Bot, Printer } from 'lucide-react';

const SENSOR_IDS = ['ph', 'tds', 'turbidity', 'temperature', 'ec', 'do', 'level'];

export default function Report() {
  const { user } = useAuth();
  const { state } = useSim();
  const [openId, setOpenId] = useState<string | null>(state.reports[0]?.id ?? null);
  const latest = state.reports[0];
  const report = latest ? { ...latest } : null;
  const snapshot = report ?? {
    id: 'live', timestamp: Date.now(), overall: 'normal' as const,
    readings: state.readings, tests: state.tests, tankLevel: state.tank.levelPercent,
  };
  const meta = OVERALL_META[snapshot.overall];
  const abnormal = SENSOR_IDS.map((id) => snapshot.readings[id]).filter((r) => r && r.status !== 'normal');

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Water Quality Report</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {report ? new Date(report.timestamp).toLocaleString() : 'Live readings (no test run yet)'}
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <SimBadge />
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs font-bold text-navy-800 bg-white border border-slate-200 rounded-xl px-3 py-2 hover:border-aqua-300"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* household + summary card */}
      <Card className="p-5">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div><p className="text-[11px] text-slate-400 font-semibold uppercase">Household</p><p className="font-bold text-navy-900">{user?.household}</p></div>
          <div><p className="text-[11px] text-slate-400 font-semibold uppercase">Tank</p><p className="font-bold text-navy-900">{user?.tankCapacity ?? state.tank.capacityLiters} L · {snapshot.tankLevel}% full</p></div>
          <div><p className="text-[11px] text-slate-400 font-semibold uppercase">Overall Indicator</p><StatusPill status={snapshot.overall} /></div>
        </div>
        {abnormal.length > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            Abnormal indicators: {abnormal.map((r) => `${PARAM_MAP[r!.paramId].name} ${r!.value} ${PARAM_MAP[r!.paramId].unit} (${r!.status})`).join(', ')}
          </div>
        )}
        <p className={`mt-3 text-xs ${meta.color}`}>{meta.desc}</p>
      </Card>

      {/* readings table */}
      <Card className="p-5">
        <h2 className="font-bold text-navy-900 mb-3 flex items-center gap-2"><FileText className="h-4 w-4 text-aqua-600" /> All Readings</h2>
        <div className="divide-y divide-slate-100">
          {SENSOR_IDS.map((id) => {
            const r = snapshot.readings[id];
            const p = PARAM_MAP[id];
            if (!r) return null;
            return (
              <div key={id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-semibold text-navy-900">{p.name} <span className="text-slate-400 font-normal">({p.nameBn})</span></p>
                  <p className="text-[11px] text-slate-400">Reference: {p.goodMin}–{p.goodMax} {p.unit}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-navy-900">{r.value} {p.unit}</p>
                  <StatusPill status={r.connected ? r.status : 'offline'} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* specialized tests */}
      <Card className="p-5">
        <h2 className="font-bold text-navy-900 mb-3 flex items-center gap-2"><FlaskConical className="h-4 w-4 text-violet-500" /> Specialized Lab Tests</h2>
        <div className="space-y-2">
          {(['arsenic', 'microbial'] as const).map((id) => {
            const m = snapshot.tests[id];
            return (
              <div key={id} className="flex items-center justify-between rounded-xl bg-violet-50/60 border border-violet-100 px-3 py-2.5">
                <div>
                  <p className="text-sm font-bold text-navy-900">{m.name}</p>
                  <p className="text-[11px] text-slate-500">{m.description}</p>
                </div>
                <p className={`text-xs font-bold ${m.status === 'positive' ? 'text-red-600' : m.status === 'negative' ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {m.resultLabel ?? 'Not tested'}
                </p>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">Arsenic and microbial contamination cannot be measured by routine sensors. Unavailable results mean drinking-water safety is unconfirmed.</p>
      </Card>

      {/* AI recommendations */}
      <Card className="p-5">
        <h2 className="font-bold text-navy-900 mb-2 flex items-center gap-2"><Bot className="h-4 w-4 text-aqua-600" /> AI Recommendations</h2>
        <pre className="whitespace-pre-wrap font-sans text-sm text-slate-600 leading-relaxed">{generateWaterSummary(state)}</pre>
      </Card>

      {/* previous reports */}
      {state.reports.length > 0 && (
        <Card className="p-5">
          <h2 className="font-bold text-navy-900 mb-3">Previous Simulated Reports</h2>
          <div className="space-y-2">
            {state.reports.map((r) => (
              <button
                key={r.id}
                onClick={() => setOpenId(openId === r.id ? null : r.id)}
                className="w-full flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5 hover:border-aqua-300 transition text-left"
              >
                <div>
                  <p className="text-sm font-semibold text-navy-900">{new Date(r.timestamp).toLocaleString()}</p>
                  <p className="text-[11px] text-slate-400">Level {r.tankLevel}% · {Object.values(r.readings).filter((x) => x.status !== 'normal').length} abnormal params</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={r.overall} />
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition ${openId === r.id ? 'rotate-180' : ''}`} />
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
