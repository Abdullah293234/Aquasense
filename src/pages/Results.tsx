import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, FileText, RotateCcw, Home as HomeIcon, FlaskConical, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useSim } from '../sim/engine';
import { OVERALL_META } from '../sim/params';
import { generateWaterSummary } from '../sim/ai';
import { Card, StatusPill, SimBadge, ReadingCard } from '../components/ui';
import type { TestStatus } from '../types';

const SENSOR_IDS = ['ph', 'tds', 'turbidity', 'temperature', 'ec', 'do', 'level'];

const TEST_STATUSES: { id: TestStatus; label: string }[] = [
  { id: 'not_tested', label: 'Not Tested' },
  { id: 'pending', label: 'Pending' },
  { id: 'negative', label: 'Negative (Sim)' },
  { id: 'positive', label: 'Positive (Sim)' },
  { id: 'lab_required', label: 'Lab Required' },
];

export default function Results() {
  const { state, overall, drinking, setTestStatus } = useSim();
  const nav = useNavigate();
  const [showAi, setShowAi] = useState(true);
  const meta = OVERALL_META[overall];
  const aiText = generateWaterSummary(state);

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Water Test Results</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {state.lastTestAt ? new Date(state.lastTestAt).toLocaleString() : 'Latest simulated readings'}
          </p>
        </div>
        <SimBadge />
      </div>

      {/* overall banner */}
      <Card className={`p-5 border ${meta.bg}`}>
        <div className="flex items-center gap-3">
          {overall === 'normal' ? <CheckCircle2 className="h-8 w-8 text-emerald-500" /> : <AlertTriangle className="h-8 w-8 text-amber-500" />}
          <div className="flex-1">
            <StatusPill status={overall} />
            <p className="text-xs text-slate-600 mt-1.5">{meta.desc}</p>
          </div>
        </div>
        {/* drinking safety line */}
        <div className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${drinking.status === 'of_concern' ? 'bg-red-100 text-red-800' : drinking.status === 'unconfirmed' ? 'bg-violet-100 text-violet-800' : 'bg-emerald-100 text-emerald-800'}`}>
          Drinking water safety: {drinking.status === 'unconfirmed' ? 'UNCONFIRMED' : drinking.status === 'screening_ok' ? 'Screening OK (simulated)' : 'CONCERN — DO NOT DRINK'}
        </div>
      </Card>

      {/* sensor readings */}
      <div>
        <h2 className="font-bold text-navy-900 mb-3">Sensor Readings</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SENSOR_IDS.map((id) => (
            <ReadingCard key={id} reading={state.readings[id]} />
          ))}
        </div>
      </div>

      {/* specialized test modules */}
      <div>
        <h2 className="font-bold text-navy-900 mb-1">Specialized Lab Tests</h2>
        <p className="text-xs text-slate-500 mb-3">These require dedicated chemical/microbiological testing — ordinary sensors cannot measure them.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          {(['arsenic', 'microbial'] as const).map((id) => {
            const m = state.tests[id];
            const positive = m.status === 'positive';
            return (
              <Card key={id} className={`p-4 border ${positive ? 'border-red-300 bg-red-50/50' : 'border-violet-200 bg-violet-50/40'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-navy-900 text-sm">{m.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{m.nameBn}</p>
                  </div>
                  <FlaskConical className={`h-5 w-5 ${positive ? 'text-red-500' : 'text-violet-500'}`} />
                </div>
                <p className="mt-2 text-sm font-bold">
                  {m.status === 'not_tested' ? 'Not tested yet' : m.resultLabel}
                  {m.lastTest && <span className="block text-[10px] font-normal text-slate-400">{new Date(m.lastTest).toLocaleString()}</span>}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 leading-snug">{m.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {TEST_STATUSES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setTestStatus(id, s.id)}
                      className={`text-[10px] font-bold rounded-lg px-2 py-1 border transition ${
                        m.status === s.id ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-500 border-slate-200 hover:border-aqua-300'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* AI explanation */}
      <Card className="p-5">
        <button onClick={() => setShowAi(!showAi)} className="w-full flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold text-navy-900"><Bot className="h-5 w-5 text-aqua-600" /> AquaSense AI Explanation</span>
          <span className="text-xs text-slate-400">{showAi ? 'hide' : 'show'}</span>
        </button>
        {showAi && (
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-slate-600 leading-relaxed">{aiText}</pre>
        )}
        <Link to="/assistant" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-aqua-600 hover:underline">
          Ask AquaSense AI a question →
        </Link>
      </Card>

      {/* actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Link to="/report" className="rounded-xl bg-navy-800 text-white font-bold text-sm py-3 flex items-center justify-center gap-2 hover:bg-navy-700">
          <FileText className="h-4 w-4" /> Detailed Report
        </Link>
        <Link to="/assistant" className="rounded-xl bg-aqua-50 border border-aqua-200 text-navy-800 font-bold text-sm py-3 flex items-center justify-center gap-2 hover:bg-aqua-100">
          <Bot className="h-4 w-4" /> Ask AI
        </Link>
        <button onClick={() => nav('/test')} className="rounded-xl bg-white border border-slate-200 text-navy-800 font-bold text-sm py-3 flex items-center justify-center gap-2 hover:border-aqua-300">
          <RotateCcw className="h-4 w-4" /> Test Again
        </button>
        <Link to="/" className="rounded-xl bg-white border border-slate-200 text-navy-800 font-bold text-sm py-3 flex items-center justify-center gap-2 hover:border-aqua-300">
          <HomeIcon className="h-4 w-4" /> Home
        </Link>
      </div>
    </div>
  );
}
