import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { Droplets } from 'lucide-react';
import { OVERALL_META, STATUS_META, PARAM_MAP } from '../sim/params';
import { useSim } from '../sim/engine';
import type { OverallStatus, ParamStatus, SensorReading } from '../types';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  return (
    <div className={`rounded-2xl bg-gradient-to-br from-aqua-400 to-navy-700 text-white flex items-center justify-center shadow-lg shadow-aqua-500/30 ${cls}`}>
      <Droplets className={size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'} />
    </div>
  );
}

export function StatusPill({ status, lang = 'en' }: { status: ParamStatus | 'offline' | OverallStatus; lang?: 'en' | 'bn' }) {
  const meta = OVERALL_META[status as OverallStatus] ?? STATUS_META[status as ParamStatus];
  if (!meta) return null;
  const isOverall = status in OVERALL_META;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.bg} ${meta.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${'dot' in meta ? meta.dot : 'bg-current'}`} />
      {lang === 'bn' && 'labelBn' in meta ? meta.labelBn : meta.label}
      {!isOverall && <span className="sr-only">{status}</span>}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border border-slate-200/80 bg-white shadow-[0_2px_16px_rgba(14,32,56,0.06)] ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <h2 className="text-base font-bold text-navy-900">{title}</h2>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function SimBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold tracking-wide text-sky-700 uppercase">
      Simulated Data
    </span>
  );
}

// ─── Tank illustration with sensor nodes ───────────────────────────────────

export interface SensorNodeState {
  id: string;
  status: 'idle' | 'active' | 'done' | 'error';
}

export function TankIllustration({
  levelPercent,
  leakage,
  sensorStates,
  compact = false,
}: {
  levelPercent: number;
  leakage: boolean;
  sensorStates?: Record<string, SensorNodeState['status']>;
  compact?: boolean;
}) {
  const h = compact ? 220 : 300;
  const waterH = (levelPercent / 100) * (h - 60);
  const nodePos: Record<string, { x: number; y: number; label: string }> = {
    ph: { x: 70, y: 90, label: 'pH' },
    tds: { x: 130, y: 140, label: 'TDS' },
    turbidity: { x: 80, y: 200, label: 'Turb' },
    temperature: { x: 140, y: 60, label: 'Temp' },
    ec: { x: 60, y: 150, label: 'EC' },
    do: { x: 120, y: 230, label: 'DO' },
    level: { x: 200, y: 110, label: 'Level' },
  };
  const nodeColor = (s?: SensorNodeState['status']) =>
    s === 'done' ? '#10b981' : s === 'active' ? '#38bdf8' : s === 'error' ? '#ef4444' : '#94a3b8';

  return (
    <svg viewBox={`0 0 260 ${h}`} className="w-full h-auto">
      <defs>
        <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#0369a1" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="tankG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      {/* tank body */}
      <rect x="30" y="30" width="200" height={h - 70} rx="18" fill="url(#tankG)" stroke="#7dd3fc" strokeWidth="3" />
      {/* water */}
      <clipPath id="tankClip"><rect x="33" y="33" width="194" height={h - 76} rx="15" /></clipPath>
      <g clipPath="url(#tankClip)">
        <rect x="33" y={h - 36 - waterH} width="194" height={waterH + 40} fill="url(#waterG)" />
        {/* waves */}
        <path d={`M33 ${h - 36 - waterH} q 24 -8 48 0 t 48 0 t 48 0 t 50 0 v 12 h -194 z`} fill="#bae6fd" opacity="0.7">
          <animate attributeName="d" dur="3s" repeatCount="indefinite"
            values={`M33 ${h - 36 - waterH} q 24 -8 48 0 t 48 0 t 48 0 t 50 0 v 12 h -194 z;
                    M33 ${h - 36 - waterH} q 24 8 48 0 t 48 0 t 48 0 t 50 0 v 12 h -194 z;
                    M33 ${h - 36 - waterH} q 24 -8 48 0 t 48 0 t 48 0 t 50 0 v 12 h -194 z`} />
        </path>
      </g>
      {/* level ticks */}
      {[25, 50, 75].map((p) => (
        <g key={p}>
          <line x1="30" y1={h - 36 - ((h - 70) * p) / 100} x2="44" y2={h - 36 - ((h - 70) * p) / 100} stroke="#94a3b8" strokeWidth="1.5" />
          <text x="48" y={h - 33 - ((h - 70) * p) / 100} fontSize="9" fill="#64748b">{p}%</text>
        </g>
      ))}
      {/* lid */}
      <rect x="22" y="18" width="216" height="16" rx="8" fill="#cbd5e1" stroke="#94a3b8" />
      {/* inlet/outlet pipes */}
      <rect x="215" y="40" width="26" height="10" rx="4" fill="#94a3b8" />
      <rect x="215" y={h - 80} width="26" height="10" rx="4" fill="#94a3b8" />
      {/* sensor nodes */}
      {Object.entries(nodePos).map(([id, pos]) => {
        const st = sensorStates?.[id];
        const inside = pos.y > h - 40 - waterH; // below water surface => submerged
        return (
          <g key={id}>
            <line x1={pos.x} y1="34" x2={pos.x} y2={pos.y - 8} stroke={nodeColor(st)} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
            <circle cx={pos.x} cy={pos.y} r="11" fill={nodeColor(st)} opacity={st === 'active' ? 0.9 : 0.25}>
              {st === 'active' && <animate attributeName="r" values="11;14;11" dur="1s" repeatCount="indefinite" />}
            </circle>
            <circle cx={pos.x} cy={pos.y} r="4.5" fill="#fff" opacity={st === 'idle' ? 0.5 : 1} />
            <text x={pos.x} y={pos.y + 24} fontSize="9" textAnchor="middle" fill="#475569" fontWeight="600">{pos.label}</text>
            {inside && st !== 'idle' && (
              <circle cx={pos.x} cy={pos.y} r="16" fill="none" stroke={nodeColor(st)} strokeWidth="1" opacity="0.4">
                <animate attributeName="r" values="12;20" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.5;0" dur="1.6s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        );
      })}
      {/* leakage indicator */}
      {leakage && (
        <g>
          <path d={`M120 ${h - 30} q 4 14 -2 22`} stroke="#ef4444" strokeWidth="3" fill="none" strokeLinecap="round">
            <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite" />
          </path>
          <text x="120" y={h - 2} fontSize="10" textAnchor="middle" fill="#ef4444" fontWeight="700">LEAK!</text>
        </g>
      )}
      {/* level label */}
      <text x="130" y={h - 44 - waterH} fontSize="11" textAnchor="middle" fill="#0369a1" fontWeight="700">
        {levelPercent}%
      </text>
    </svg>
  );
}

// small reading card used on results
export function ReadingCard({ reading }: { reading: SensorReading }) {
  const p = PARAM_MAP[reading.paramId];
  const meta = STATUS_META[reading.status];
  const { historyFor } = useSim();
  const spark = useMemo(() => {
    const pts = historyFor(24 * 60 * 60 * 1000);
    const step = Math.max(1, Math.floor(pts.length / 60));
    return pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((pt) => ({ v: pt.values[reading.paramId] ?? null }));
  }, [historyFor, reading.paramId]);
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{p.name}</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {reading.value}
            <span className="text-sm font-semibold text-slate-400 ml-1">{p.unit}</span>
          </p>
        </div>
        <span className={`mt-1 h-2.5 w-2.5 rounded-full ${meta.dot}`} />
      </div>
      <div className="h-10 mt-2 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={spark} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
            <YAxis hide domain={['auto', 'auto']} />
            <Line type="monotone" dataKey="v" stroke={reading.status === 'normal' ? '#10b981' : reading.status === 'warning' ? '#f59e0b' : '#ef4444'} strokeWidth={1.5} dot={false} connectNulls={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[9px] text-slate-300 -mt-1 mb-1">24h trend · simulated</p>
      <p className={`mt-1 text-[11px] font-semibold ${meta.color}`}>{meta.label}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{p.description}</p>
    </Card>
  );
}
