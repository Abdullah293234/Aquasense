import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play, CheckCircle2, Loader2, Wifi, Cloud, Cpu, FileCheck2,
  FlaskConical, SkipForward, ScanLine,
} from 'lucide-react';
import { useSim } from '../sim/engine';
import { PARAM_MAP } from '../sim/params';
import { Card, SimBadge, TankIllustration } from '../components/ui';

type Phase = 'ready' | 'running' | 'done';
type StepStatus = 'pending' | 'active' | 'done';
type SensorStage = 'idle' | 'init' | 'connecting' | 'measuring' | 'received' | 'error';

const SENSOR_IDS = ['ph', 'tds', 'turbidity', 'temperature', 'ec', 'do', 'level'];

interface Step { id: string; label: string; icon: any }

const STEPS: Step[] = [
  { id: 'init', label: 'Initialize monitoring system', icon: Cpu },
  { id: 'sensors', label: 'Activate virtual sensors', icon: FlaskConical },
  { id: 'esp32', label: 'Send data to ESP32', icon: Cpu },
  { id: 'wifi', label: 'Transmit over Wi-Fi', icon: Wifi },
  { id: 'cloud', label: 'Receive in AquaSense cloud', icon: Cloud },
  { id: 'report', label: 'Generate Water Quality Report', icon: FileCheck2 },
];

const STAGE_LABEL: Record<SensorStage, string> = {
  idle: 'Waiting',
  init: 'Initializing…',
  connecting: 'Connecting…',
  measuring: 'Measuring…',
  received: 'Data Received',
  error: 'Error',
};

export default function TestWater() {
  const { state, recordWaterTest } = useSim();
  const nav = useNavigate();
  const [phase, setPhase] = useState<Phase>('ready');
  const [mode, setMode] = useState<'all' | 'single'>('all');
  const [selected, setSelected] = useState<string>('ph');
  const [activeIds, setActiveIds] = useState<string[]>(SENSOR_IDS);
  const [stepIdx, setStepIdx] = useState(-1);
  const [sensorIdx, setSensorIdx] = useState(-1);
  const [stages, setStages] = useState<Record<string, SensorStage>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const sensorStates = useMemo(() => {
    const m: Record<string, 'idle' | 'active' | 'done' | 'error'> = {};
    SENSOR_IDS.forEach((id) => {
      const st = stages[id] || 'idle';
      m[id] = st === 'received' ? 'done' : st === 'idle' ? 'idle' : st === 'error' ? 'error' : 'active';
    });
    return m;
  }, [stages]);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  useEffect(() => () => clearTimers(), []);

  const start = (ids: string[]) => {
    clearTimers();
    setActiveIds(ids);
    setPhase('running');
    setStepIdx(0);
    setSensorIdx(-1);
    setStages(Object.fromEntries(SENSOR_IDS.map((id) => [id, ids.includes(id) ? 'idle' : 'idle'])));

    // Step 0 done → step 1 (sensors)
    later(() => {
      setStepIdx(1);
      // activate selected sensors sequentially: init → connecting → measuring → received
      ids.forEach((id, i) => {
        const base = i * 1300;
        later(() => setStages((s) => ({ ...s, [id]: 'init' })), base);
        later(() => setStages((s) => ({ ...s, [id]: 'connecting' })), base + 350);
        later(() => setStages((s) => ({ ...s, [id]: 'measuring' })), base + 700);
        later(() => setStages((s) => ({ ...s, [id]: 'received' })), base + 1150);
        later(() => setSensorIdx(i + 1), base + 1150);
      });
      const sensorsEnd = ids.length * 1300 + 400;
      later(() => setStepIdx(2), sensorsEnd);
      later(() => setStepIdx(3), sensorsEnd + 1200);
      later(() => setStepIdx(4), sensorsEnd + 2400);
      later(() => setStepIdx(5), sensorsEnd + 3600);
      later(() => {
        setPhase('done');
        recordWaterTest();
        later(() => nav('/results'), 900);
      }, sensorsEnd + 4600);
    }, 900);
  };

  const skip = () => {
    clearTimers();
    setStages(Object.fromEntries(activeIds.map((id) => [id, 'received' as SensorStage])));
    recordWaterTest();
    nav('/results');
  };

  const progress = phase === 'ready' ? 0 : phase === 'done' ? 100 : Math.round(((stepIdx + (sensorIdx >= 0 && stepIdx === 1 ? sensorIdx / Math.max(1, activeIds.length) : 0)) / STEPS.length) * 100);

  // ── READY SCREEN ──
  if (phase === 'ready') {
    return (
      <div className="max-w-2xl mx-auto space-y-5 animate-rise">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Test Your Water</h1>
          <p className="text-sm text-slate-500 mt-1">Run a simulated water quality check using your virtual tank sensors.</p>
        </div>
        <Card className="p-6">
          <TankIllustration levelPercent={state.tank.levelPercent} leakage={state.tank.leakage} />
          <div className="mt-2 flex items-center justify-center gap-2">
            <SimBadge />
            <span className="text-[11px] text-slate-400">No physical sensors or real water are connected.</span>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-semibold text-navy-900 mb-3">Sensors installed in your tank</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SENSOR_IDS.map((id) => {
              const p = PARAM_MAP[id];
              const isSel = mode === 'single' && selected === id;
              return (
                <button
                  key={id}
                  onClick={() => { setMode('single'); setSelected(id); }}
                  className={`rounded-xl border px-3 py-2 text-center transition ${
                    isSel ? 'bg-aqua-50 border-aqua-400 ring-2 ring-aqua-200' : 'bg-slate-50 border-slate-100 hover:border-aqua-300'
                  }`}
                >
                  <p className="text-xs font-bold text-navy-800">{p.name}</p>
                  <p className="text-[10px] text-slate-400">{p.unit || '—'}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Tap a sensor to test it individually, or use the buttons below. Arsenic & microbial contamination are tested separately as specialized lab modules.
          </p>
        </Card>

        {/* two test options */}
        <div className="grid sm:grid-cols-2 gap-3">
          <button
            onClick={() => start(SENSOR_IDS)}
            className="rounded-2xl bg-gradient-to-r from-aqua-500 to-navy-700 text-white font-extrabold text-base py-4 flex items-center justify-center gap-3 shadow-xl shadow-aqua-500/30 hover:opacity-90 active:scale-[0.99] transition"
          >
            <Play className="h-6 w-6" /> TEST ALL
          </button>
          <button
            onClick={() => start([selected])}
            className="rounded-2xl bg-white border-2 border-aqua-300 text-navy-900 font-extrabold text-base py-4 flex items-center justify-center gap-3 shadow-lg shadow-aqua-500/10 hover:border-aqua-400 hover:bg-aqua-50/50 active:scale-[0.99] transition"
          >
            <ScanLine className="h-6 w-6 text-aqua-600" /> TEST {PARAM_MAP[selected].name.toUpperCase()}
          </button>
        </div>
        <p className="text-center text-[11px] text-slate-400">
          TEST ALL runs every sensor · Individual test runs only the selected sensor ({PARAM_MAP[selected].name})
        </p>
      </div>
    );
  }

  // ── RUNNING / DONE ──
  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-rise">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            {activeIds.length === 1 ? `Testing ${PARAM_MAP[activeIds[0]].name}…` : 'Testing your water…'}
          </h1>
          <p className="text-sm text-slate-500">
            {activeIds.length === 1
              ? `Individual sensor test — ${PARAM_MAP[activeIds[0]].name} (${PARAM_MAP[activeIds[0]].unit || 'pH'})`
              : 'Simulated sensor activation sequence'}
          </p>
        </div>
        {phase === 'running' && (
          <button onClick={skip} className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-800 border border-slate-200 rounded-lg px-3 py-1.5">
            <SkipForward className="h-3.5 w-3.5" /> Skip
          </button>
        )}
      </div>

      {/* progress */}
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-aqua-400 to-aqua-600 transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <Card className="p-5">
        <TankIllustration levelPercent={state.tank.levelPercent} leakage={state.tank.leakage} sensorStates={sensorStates} />
      </Card>

      {/* steps */}
      <Card className="p-5">
        <div className="space-y-3">
          {STEPS.map((s, i) => {
            const status: StepStatus = i < stepIdx || phase === 'done' ? 'done' : i === stepIdx ? 'active' : 'pending';
            return (
              <div key={s.id} className={`flex items-center gap-3 ${status === 'pending' ? 'opacity-40' : ''}`}>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                  status === 'done' ? 'bg-emerald-100 text-emerald-600' : status === 'active' ? 'bg-aqua-100 text-aqua-600' : 'bg-slate-100 text-slate-400'
                }`}>
                  {status === 'done' ? <CheckCircle2 className="h-4.5 w-4.5 h-[18px] w-[18px]" /> : status === 'active' ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <s.icon className="h-[18px] w-[18px]" />}
                </div>
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${status === 'pending' ? 'text-slate-400' : 'text-navy-900'}`}>{s.label}</p>
                  {s.id === 'sensors' && status === 'active' && (
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {activeIds.map((id) => {
                        const st = stages[id] || 'idle';
                        return (
                          <div key={id} className={`rounded-lg px-2 py-1.5 text-center border ${
                            st === 'received' ? 'bg-emerald-50 border-emerald-200' : st === 'idle' ? 'bg-slate-50 border-slate-100' : 'bg-aqua-50 border-aqua-200'
                          }`}>
                            <p className="text-[10px] font-bold text-navy-800">{PARAM_MAP[id].name}</p>
                            <p className={`text-[9px] font-semibold ${st === 'received' ? 'text-emerald-600' : st === 'idle' ? 'text-slate-400' : 'text-aqua-600'}`}>
                              {STAGE_LABEL[st]}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {phase === 'done' && (
        <Card className="p-5 text-center border-emerald-200 bg-emerald-50/60">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
          <p className="font-bold text-emerald-800">Test complete!</p>
          <p className="text-xs text-emerald-600 mt-1">Opening your Water Quality Report…</p>
        </Card>
      )}
      <p className="text-center text-[11px] text-slate-400">All measurements on this screen are SIMULATED.</p>
    </div>
  );
}
