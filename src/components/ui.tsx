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

// ─── 3D-style smart tank visualization ─────────────────────────────────────

export interface SensorNodeState {
  id: string;
  status: 'idle' | 'active' | 'done' | 'error';
}

const TANK = { x: 110, y: 50, w: 170, h: 230, rx: 22 };
const TANK_TOP = TANK.y + 4;
const TANK_BOTTOM = TANK.y + TANK.h - 4;

// Plausible probe layout — level sensor is ultrasonic (top, non-submerged),
// temperature near surface, DO mid-column, pTDS/EC submerged, turbidity near bottom.
interface ProbeDef {
  id: string;
  name: string;
  x: number; y: number;      // probe position inside tank
  side: 'left' | 'right' | 'top';
  cableTo: number;           // y where cable meets rim
  submerged: boolean;
}

const PROBES: ProbeDef[] = [
  { id: 'level',       name: 'Level',       x: 232, y: 74,  side: 'right', cableTo: TANK_TOP, submerged: false },
  { id: 'temperature', name: 'Temperature', x: 142, y: 102, side: 'left',  cableTo: TANK_TOP, submerged: true },
  { id: 'ph',          name: 'pH',          x: 132, y: 168, side: 'left',  cableTo: TANK_TOP, submerged: true },
  { id: 'do',          name: 'DO',          x: 196, y: 188, side: 'left',  cableTo: TANK_TOP, submerged: true },
  { id: 'ec',          name: 'EC',          x: 236, y: 142, side: 'right', cableTo: TANK_TOP, submerged: true },
  { id: 'tds',         name: 'TDS',         x: 246, y: 216, side: 'right', cableTo: TANK_TOP, submerged: true },
  { id: 'turbidity',   name: 'Turbidity',   x: 158, y: 244, side: 'left',  cableTo: TANK_TOP, submerged: true },
];

const NODE_COLOR: Record<string, string> = {
  idle: '#94a3b8', active: '#38bdf8', done: '#34d399', error: '#f87171',
};

export function TankIllustration({
  levelPercent,
  leakage,
  sensorStates,
}: {
  levelPercent: number;
  leakage: boolean;
  sensorStates?: Record<string, SensorNodeState['status']>;
}) {
  const lvl = Math.min(100, Math.max(0, levelPercent));
  const waterTop = TANK_BOTTOM - (lvl / 100) * (TANK_BOTTOM - TANK_TOP);

  const probeEl = (p: ProbeDef) => {
    const st = sensorStates?.[p.id] ?? 'idle';
    const color = NODE_COLOR[st];
    const submerged = p.submerged && waterTop < p.y + 6;
    return (
      <g key={p.id} opacity={submerged || !p.submerged ? 1 : 0.45}>
        {/* cable to rim */}
        <line x1={p.x} y1={p.y - 8} x2={p.x} y2={p.cableTo} stroke="#cbd5e1" strokeWidth="1.2" opacity="0.7" />
        {/* scan beam while measuring */}
        {st === 'active' && (
          <rect x={TANK.x + 6} y={p.y - 7} width={TANK.w - 12} height="14" rx="7" fill="#bae6fd" opacity="0.35">
            <animate attributeName="opacity" values="0.15;0.55;0.15" dur="0.9s" repeatCount="indefinite" />
          </rect>
        )}
        {/* pulse rings */}
        {st === 'active' && [0, 1].map((i) => (
          <circle key={i} cx={p.x} cy={p.y} r="10" fill="none" stroke={color} strokeWidth="1.5">
            <animate attributeName="r" values="8;22" dur="1.4s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;0" dur="1.4s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {/* probe body */}
        {p.id === 'level' ? (
          // ultrasonic level sensor: small housing + downward signal arcs
          <g>
            <rect x={p.x - 9} y={p.y - 7} width="18" height="12" rx="4" fill="#f1f5f9" stroke={color} strokeWidth="1.6" />
            <circle cx={p.x} cy={p.y - 1} r="2.4" fill={color} />
            {[0, 1].map((i) => (
              <path key={i} d={`M ${p.x - 5 + i * 10} ${p.y + 6} q 0 5 ${i === 0 ? -3 : 3} 8`} stroke={color} strokeWidth="1.2" fill="none" opacity={st === 'idle' ? 0.35 : 0.9}>
                {st === 'active' && <animate attributeName="opacity" values="0.9;0.2;0.9" dur="0.8s" repeatCount="indefinite" />}
              </path>
            ))}
          </g>
        ) : (
          // submerged probe: capsule + tip
          <g>
            <rect x={p.x - 8} y={p.y - 4} width="16" height="8" rx="4" fill={st === 'idle' ? '#e2e8f0' : color} opacity={st === 'idle' ? 0.9 : 0.95} transform={`rotate(-18 ${p.x} ${p.y})`} />
            <circle cx={p.x + 7} cy={p.y + 3} r="2.6" fill={st === 'idle' ? '#cbd5e1' : '#ffffff'} />
          </g>
        )}
        {/* status dot */}
        <circle cx={p.x + (p.side === 'right' ? -12 : 12)} cy={p.y} r="3" fill={color}>
          {st === 'active' && <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite" />}
        </circle>
      </g>
    );
  };

  const labelEl = (p: ProbeDef) => {
    const st = sensorStates?.[p.id] ?? 'idle';
    const color = NODE_COLOR[st];
    const ly = p.y;
    const lx = p.side === 'left' ? 74 : 342;
    const anchor = p.side === 'left' ? 'end' : 'start';
    const lineX = p.side === 'left' ? p.x - 14 : p.x + 14;
    return (
      <g key={`lbl-${p.id}`}>
        <line x1={lineX} y1={ly} x2={lx + (p.side === 'left' ? 6 : -6)} y2={ly} stroke="#e2e8f0" strokeWidth="1" />
        <circle cx={lx + (p.side === 'left' ? 2 : -2)} cy={ly} r="3" fill={color} />
        <text x={lx} y={ly + 3.5} fontSize="10.5" fontWeight="700" fill="#334155" textAnchor={anchor}>{p.name}</text>
      </g>
    );
  };

  return (
    <svg viewBox="0 0 430 370" className="w-full h-auto select-none">
      <defs>
        <linearGradient id="waterG3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="glassG3" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="18%" stopColor="#e0f2fe" stopOpacity="0.55" />
          <stop offset="85%" stopColor="#bae6fd" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="rimG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <clipPath id="tankClip3">
          <rect x={TANK.x + 3} y={TANK_TOP} width={TANK.w - 6} height={TANK_BOTTOM - TANK_TOP} rx={TANK.rx - 4} />
        </clipPath>
      </defs>

      {/* ── outlet pipe + flow sensor (right, non-submerged) ── */}
      <rect x={TANK.x + TANK.w - 6} y={TANK_BOTTOM - 14} width="46" height="12" rx="5" fill="#cbd5e1" />
      <rect x={292} y={TANK_BOTTOM - 17} width="16" height="18" rx="4" fill="#f1f5f9" stroke={NODE_COLOR[sensorStates?.flow ?? 'idle']} strokeWidth="1.6" />
      <text x="344" y={TANK_BOTTOM - 4} fontSize="10.5" fontWeight="700" fill="#334155">Flow</text>
      <line x1="308" y1={TANK_BOTTOM - 8} x2="336" y2={TANK_BOTTOM - 8} stroke="#e2e8f0" strokeWidth="1" />

      {/* ── tank body (glass) ── */}
      <rect x={TANK.x} y={TANK.y} width={TANK.w} height={TANK.h} rx={TANK.rx} fill="url(#glassG3)" stroke="#7dd3fc" strokeWidth="3" />
      {/* 3D top rim */}
      <ellipse cx={TANK.x + TANK.w / 2} cy={TANK.y} rx={TANK.w / 2} ry="10" fill="url(#rimG)" stroke="#94a3b8" strokeWidth="1.5" />
      <ellipse cx={TANK.x + TANK.w / 2} cy={TANK.y + 2} rx={TANK.w / 2 - 8} ry="7" fill="#e0f2fe" opacity="0.8" />

      {/* ── water (clipped) ── */}
      <g clipPath="url(#tankClip3)">
        <rect x={TANK.x} y={waterTop} width={TANK.w} height={TANK_BOTTOM - waterTop + 8} fill="url(#waterG3)" />
        {/* surface wave */}
        <path
          d={`M ${TANK.x} ${waterTop} q 21 -7 42 0 t 42 0 t 42 0 t 42 0 V ${waterTop + 14} H ${TANK.x} Z`}
          fill="#e0f2fe" opacity="0.65"
        >
          <animate attributeName="d" dur="3.2s" repeatCount="indefinite"
            values={`M ${TANK.x} ${waterTop} q 21 -7 42 0 t 42 0 t 42 0 t 42 0 V ${waterTop + 14} H ${TANK.x} Z;
                    M ${TANK.x} ${waterTop} q 21 7 42 0 t 42 0 t 42 0 t 42 0 V ${waterTop + 14} H ${TANK.x} Z;
                    M ${TANK.x} ${waterTop} q 21 -7 42 0 t 42 0 t 42 0 t 42 0 V ${waterTop + 14} H ${TANK.x} Z`} />
        </path>
        {/* rising bubbles */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={TANK.x + 40 + i * 45} cy={TANK_BOTTOM - 14 - i * 22} r="2.5" fill="#ffffff" opacity="0.5">
            <animate attributeName="cy" values={`${TANK_BOTTOM - 14 - i * 22};${waterTop + 8}`} dur={`${4 + i * 1.3}s`} repeatCount="indefinite" begin={`${i * 0.9}s`} />
            <animate attributeName="opacity" values="0;0.55;0" dur={`${4 + i * 1.3}s`} repeatCount="indefinite" begin={`${i * 0.9}s`} />
          </circle>
        ))}
        {/* glass highlight */}
        <rect x={TANK.x + 8} y={TANK_TOP + 10} width="16" height={TANK.h - 40} rx="8" fill="#ffffff" opacity="0.28" />
      </g>

      {/* level % badge on water surface */}
      <g>
        <rect x={TANK.x + TANK.w / 2 - 26} y={Math.max(waterTop - 26, TANK_TOP + 4)} width="52" height="18" rx="9" fill="#0e7490" opacity="0.9" />
        <text x={TANK.x + TANK.w / 2} y={Math.max(waterTop - 26, TANK_TOP + 4) + 13} fontSize="11" fontWeight="800" fill="#fff" textAnchor="middle">{lvl}%</text>
      </g>

      {/* ── probes + labels ── */}
      {PROBES.map(probeEl)}
      {PROBES.map(labelEl)}

      {/* ── level gauge (right exterior) ── */}
      <g>
        <rect x="402" y={TANK_TOP} width="8" height={TANK.h - 8} rx="4" fill="#e2e8f0" />
        <rect x="402" y={TANK_BOTTOM - ((TANK.h - 8) * lvl) / 100} width="8" height={((TANK.h - 8) * lvl) / 100} rx="4" fill="#0ea5e9" />
        {[25, 50, 75].map((p) => (
          <line key={p} x1="398" y1={TANK_BOTTOM - ((TANK.h - 8) * p) / 100} x2="410" y2={TANK_BOTTOM - ((TANK.h - 8) * p) / 100} stroke="#94a3b8" strokeWidth="1" />
        ))}
      </g>

      {/* ── leakage drip at bottom valve ── */}
      {leakage && (
        <g>
          <rect x={TANK.x + TANK.w / 2 - 8} y={TANK_BOTTOM + 2} width="16" height="8" rx="3" fill="#94a3b8" />
          <circle cx={TANK.x + TANK.w / 2} cy={TANK_BOTTOM + 22} r="3.5" fill="#38bdf8">
            <animate attributeName="cy" values={`${TANK_BOTTOM + 14};${TANK_BOTTOM + 40}`} dur="0.9s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;0" dur="0.9s" repeatCount="indefinite" />
          </circle>
          <text x={TANK.x + TANK.w / 2} y={TANK_BOTTOM + 58} fontSize="11" fontWeight="800" fill="#ef4444" textAnchor="middle">LEAK</text>
        </g>
      )}
    </svg>
  );
}

// ─── Live sensor information panel ─────────────────────────────────────────

const PANEL_ORDER = ['ph', 'tds', 'turbidity', 'temperature', 'ec', 'do', 'level'];

export function SensorStatusPanel({ readings, highlightId }: {
  readings: Record<string, import('../types').SensorReading>;
  highlightId?: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {PANEL_ORDER.map((id) => {
        const r = readings[id];
        const p = PARAM_MAP[id];
        if (!r) return null;
        const meta = STATUS_META[r.status];
        const hl = highlightId === id;
        return (
          <div
            key={id}
            className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
              hl ? 'border-aqua-400 bg-aqua-50 ring-2 ring-aqua-200' : 'border-slate-100 bg-slate-50/60'
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${meta.dot} ${hl ? 'animate-pulse-soft' : ''}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-navy-900 leading-tight">{p.name}</p>
              <p className={`text-[10px] font-semibold ${meta.color}`}>{meta.label}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-extrabold text-navy-900">
                {r.value}<span className="text-[10px] font-semibold text-slate-400 ml-0.5">{p.unit}</span>
              </p>
              <p className={`text-[9px] font-bold ${r.connected ? 'text-emerald-500' : 'text-red-500'}`}>
                {r.connected ? 'CONNECTED' : 'OFFLINE'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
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
