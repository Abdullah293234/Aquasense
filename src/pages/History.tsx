import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceArea } from 'recharts';
import { useSim } from '../sim/engine';
import { PARAMS, PARAM_MAP } from '../sim/params';
import { Card, SimBadge } from '../components/ui';

const RANGES = [
  { id: '1h', label: 'Last 1 Hour', ms: 60 * 60 * 1000 },
  { id: '24h', label: 'Last 24 Hours', ms: 24 * 60 * 60 * 1000 },
  { id: '7d', label: 'Last 7 Days', ms: 7 * 24 * 60 * 60 * 1000 },
];

export default function History() {
  const { historyFor } = useSim();
  const [paramId, setParamId] = useState('ph');
  const [rangeId, setRangeId] = useState('24h');
  const range = RANGES.find((r) => r.id === rangeId)!;
  const p = PARAM_MAP[paramId];

  const data = useMemo(() => {
    const pts = historyFor(range.ms);
    // downsample for performance
    const step = Math.max(1, Math.floor(pts.length / 400));
    return pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((pt) => ({
      t: pt.t,
      v: pt.values[paramId] ?? null,
      time: new Date(pt.t).toLocaleString(undefined, range.ms <= 3600000 ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    }));
  }, [historyFor, range.ms, paramId]);

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Water History</h1>
          <p className="text-sm text-slate-500 mt-0.5">Historical trends from the simulation.</p>
        </div>
        <SimBadge />
      </div>

      <Card className="p-5">
        {/* controls */}
        <div className="flex flex-wrap gap-3 mb-4">
          <select
            value={paramId}
            onChange={(e) => setParamId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-aqua-400"
          >
            {PARAMS.map((pp) => (
              <option key={pp.id} value={pp.id}>{pp.name} ({pp.unit || 'pH'})</option>
            ))}
          </select>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden">
            {RANGES.map((r) => (
              <button
                key={r.id}
                onClick={() => setRangeId(r.id)}
                className={`px-3 py-2 text-xs font-bold transition ${rangeId === r.id ? 'bg-navy-800 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-3">
          {p.name}: current {p.unit ? '' : ''}reference range {p.goodMin}–{p.goodMax} {p.unit}. Hover points for exact values.
        </p>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={40} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                labelFormatter={(l, payload) => payload?.[0]?.payload?.time ?? l}
                formatter={(v: any) => [`${v} ${p.unit}`.trim(), p.name]}
              />
              {/* preferred range band */}
              <ReferenceArea y1={p.goodMin} y2={p.goodMax} fill="#34d399" fillOpacity={0.08} />
              <Line type="monotone" dataKey="v" stroke="#0284c7" strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-[10px] text-slate-400">Green band = preferred reference range. Gaps = sensor offline or system disconnected. All data SIMULATED.</p>
      </Card>
    </div>
  );
}
