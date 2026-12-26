import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  Alert,
  AlertSeverity,
  DeviceState,
  HistoryPoint,
  OverallStatus,
  SimState,
  TestModule,
  TestStatus,
} from '../types';
import { PARAMS, PARAM_MAP, classify } from './params';
import { SCENARIOS } from './scenarios';

const STORAGE_KEY = 'aquasense-state-v2';
const HISTORY_CAP = 4000;

// ─── Defaults ──────────────────────────────────────────────────────────────

const DEFAULT_VALUES: Record<string, number> = {
  ph: 7.2, tds: 220, turbidity: 0.4, temperature: 26, ec: 480, do: 7.5,
  level: 72, flow: 4.2,
};

const TEST_META: Record<'arsenic' | 'microbial', { name: string; nameBn: string; desc: string; descBn: string }> = {
  arsenic: {
    name: 'Arsenic Detection Module',
    nameBn: 'আর্সেনিক সনাক্তকরণ মডিউল',
    desc: 'Simulated specialized chemical test (e.g. colorimetric kit / lab-style assay). Arsenic cannot be measured by pH, TDS, EC or turbidity sensors. Particularly important in Bangladesh groundwater.',
    descBn: 'সিমুলেটেড বিশেষায়িত রাসায়নিক পরীক্ষা (যেমন কালারিমেট্রিক কিট / ল্যাব-স্টাইল এসে)। আর্সেনিক পিএইচ, টিডিএস, ইসি বা টার্বিডিটি সেন্সর দিয়ে মাপা যায় না। বাংলাদেশে ভূগর্ভস্থ পানির জন্য বিশেষ গুরুত্বপূর্ণ।',
  },
  microbial: {
    name: 'Microbial Contamination Test',
    nameBn: 'অণুজীব দূষণ পরীক্ষা',
    desc: 'Simulated microbiological test (e.g. coliform/E. coli presence assay). Routine electronic sensors cannot detect microbes. A positive result requires laboratory confirmation.',
    descBn: 'সিমুলেটেড অণুজীব পরীক্ষা (কলিফর্ম/E. coli উপস্থিতি এসে)। সাধারণ ইলেকট্রনিক সেন্সর অণুজীব শনাক্ত করতে পারে না। পজিটিভ ফলাফলের ল্যাবরেটরি নিশ্চিতকরণ প্রয়োজন।',
  },
};

function buildTests(status: TestStatus = 'not_tested'): Record<'arsenic' | 'microbial', TestModule> {
  const mk = (id: 'arsenic' | 'microbial'): TestModule => ({
    id,
    name: TEST_META[id].name,
    nameBn: TEST_META[id].nameBn,
    status,
    resultLabel: status === 'not_tested' ? null : status === 'negative' ? 'Negative (Simulated)' : status === 'positive' ? 'Positive (Simulated)' : status === 'pending' ? 'Testing…' : 'Lab Verification Required',
    lastTest: status === 'not_tested' ? null : Date.now(),
    description: TEST_META[id].desc,
    descriptionBn: TEST_META[id].descBn,
  });
  return { arsenic: mk('arsenic'), microbial: mk('microbial') };
}

export function defaultState(): SimState {
  const now = Date.now();
  return {
    readings: Object.fromEntries(
      PARAMS.map((p) => [
        p.id,
        {
          paramId: p.id,
          value: DEFAULT_VALUES[p.id] ?? p.goodMin,
          status: classify(p, DEFAULT_VALUES[p.id] ?? p.goodMin),
          connected: true,
          lastUpdate: now,
        },
      ]),
    ),
    tank: { capacityLiters: 1000, levelPercent: 72, inflow: true, outflow: false, leakage: false },
    devices: { esp32: true, wifi: true, cloud: true, lastTransmission: now, transmissionCount: 0 },
    tests: buildTests('not_tested'),
    alerts: [],
    history: seedHistory(),
    startedAt: now,
    scenarioName: null,
    lastTestAt: null,
    reports: [],
  };
}

// ─── Demo history seeding (clearly simulated) ─────────────────────────────

function seedHistory(): HistoryPoint[] {
  const points: HistoryPoint[] = [];
  const now = Date.now();
  // 7 days at 30-minute intervals, gentle drift around baseline
  const count = 7 * 24 * 2;
  for (let i = count; i >= 0; i--) {
    const t = now - i * 30 * 60 * 1000;
    const drift = Math.sin(i / 18) * 0.15;
    points.push({
      t,
      values: {
        ph: +(7.2 + drift + (Math.random() - 0.5) * 0.2).toFixed(1),
        tds: Math.round(220 + Math.sin(i / 25) * 15 + (Math.random() - 0.5) * 20),
        turbidity: +(0.4 + (Math.random() - 0.5) * 0.15).toFixed(1),
        temperature: +(26 + Math.sin(i / 40) * 1.5 + (Math.random() - 0.5)).toFixed(1),
        ec: Math.round(480 + (Math.random() - 0.5) * 40),
        do: +(7.5 + (Math.random() - 0.5) * 0.8).toFixed(1),
        level: Math.round(72 + Math.sin(i / 30) * 6 + (Math.random() - 0.5) * 4),
        flow: +(4 + (Math.random() - 0.5) * 2).toFixed(1),
      },
    });
  }
  // denser last 24h at 10-min intervals
  for (let i = 144; i >= 0; i--) {
    const t = now - i * 10 * 60 * 1000;
    points.push({
      t,
      values: {
        ph: +(7.2 + (Math.random() - 0.5) * 0.15).toFixed(1),
        tds: Math.round(220 + (Math.random() - 0.5) * 25),
        turbidity: +(0.4 + (Math.random() - 0.5) * 0.2).toFixed(1),
        temperature: +(26 + (Math.random() - 0.5)).toFixed(1),
        ec: Math.round(480 + (Math.random() - 0.5) * 50),
        do: +(7.5 + (Math.random() - 0.5) * 0.6).toFixed(1),
        level: Math.round(72 + (Math.random() - 0.5) * 3),
        flow: +(4.2 + (Math.random() - 0.5) * 1.5).toFixed(1),
      },
    });
  }
  return points.sort((a, b) => a.t - b.t).slice(-HISTORY_CAP);
}

// ─── Derived status helpers ────────────────────────────────────────────────

export function getOverallStatus(s: SimState): OverallStatus {
  const d = s.devices;
  const anySensorOffline = Object.values(s.readings).some((r) => !r.connected);
  if (!d.esp32 || !d.wifi || anySensorOffline) return 'offline';
  if (Object.values(s.tests).some((t) => t.status === 'positive')) return 'lab_required';
  if (s.tank.leakage) return 'risk';
  const statuses = Object.values(s.readings).map((r) => r.status);
  if (statuses.includes('risk')) return 'risk';
  if (statuses.includes('warning')) return 'warning';
  return 'normal';
}

export type DrinkingSafety = 'unconfirmed' | 'screening_ok' | 'of_concern' | 'positive';

export function getDrinkingSafety(s: SimState): { status: DrinkingSafety; note: string } {
  const arsenic = s.tests.arsenic.status;
  const microbial = s.tests.microbial.status;
  if (arsenic === 'positive' || microbial === 'positive')
    return { status: 'of_concern', note: 'A specialized test indicates possible contamination. Do NOT rely on this water for drinking. Laboratory confirmation required.' };
  if (arsenic === 'negative' && microbial === 'negative')
    return { status: 'screening_ok', note: 'Simulated tests are negative and routine sensors are normal. This is still a SIMULATION — real drinking-water safety requires accredited laboratory testing.' };
  if (arsenic === 'lab_required' || microbial === 'lab_required' || arsenic === 'pending' || microbial === 'pending')
    return { status: 'unconfirmed', note: 'A test result is pending or requires lab verification. Drinking-water safety cannot be confirmed yet.' };
  return { status: 'unconfirmed', note: 'Routine sensors cannot confirm drinking-water safety. Arsenic and microbial testing have not been performed — laboratory verification is required before drinking.' };
}

// ─── Alert engine ──────────────────────────────────────────────────────────

let alertSeq = 0;
function mkAlert(sev: AlertSeverity, title: string, titleBn: string, message: string, messageBn: string, recommendation: string, recommendationBn: string, extra?: Partial<Alert>): Alert {
  return {
    id: `alert-${Date.now()}-${alertSeq++}`,
    severity: sev,
    title, titleBn, message, messageBn, recommendation, recommendationBn,
    timestamp: Date.now(), acknowledged: false, ...extra,
  };
}

function diffAlerts(prev: SimState, next: SimState): Alert[] {
  const out: Alert[] = [];

  // Parameter status transitions
  for (const p of PARAMS) {
    const a = prev.readings[p.id];
    const b = next.readings[p.id];
    if (!a || !b) continue;
    const meta = {
      paramId: p.id,
      value: b.value,
      unit: p.unit || undefined,
    };
    if (a.status !== b.status || (a.connected && !b.connected)) {
      if (b.status === 'risk') {
        out.push(mkAlert('critical', `${p.name} critically abnormal`, `${p.nameBn} গুরুতর অস্বাভাবিক`,
          `${p.name} reading is ${b.value} ${p.unit} — outside safe screening range.`,
          `${p.name} রিডিং ${b.value} ${p.unit} — নিরাপদ স্ক্রিনিং সীমার বাইরে।`,
          'Investigate the cause, avoid drinking, and consider laboratory testing.',
          'কারণ তদন্ত করুন, পান করা এড়িয়ে চলুন এবং ল্যাবরেটরি পরীক্ষা বিবেচনা করুন।', meta));
      } else if (b.status === 'warning') {
        out.push(mkAlert('warning', `${p.name} outside preferred range`, `${p.nameBn} পছন্দের সীমার বাইরে`,
          `${p.name} reading is ${b.value} ${p.unit} — outside the preferred range.`,
          `${p.name} রিডিং ${b.value} ${p.unit} — পছন্দের সীমার বাইরে।`,
          'Monitor the trend and check tank maintenance/inputs.',
          'প্রবণতা পর্যবেক্ষণ করুন এবং ট্যাংক রক্ষণাবেক্ষণ/ইনপুট পরীক্ষা করুন।', meta));
      } else if (b.status === 'offline') {
        out.push(mkAlert('warning', `${p.name} sensor disconnected`, `${p.nameBn} সেন্সর সংযোগ বিচ্ছিন্ন`,
          `No live data from the ${p.name} sensor. Readings are frozen.`,
          `${p.name} সেন্সর থেকে লাইভ ডেটা নেই। রিডিং স্থির আছে।`,
          'Check the sensor wiring/connection on the hardware simulator.',
          'হার্ডওয়্যার সিমুলেটরে সেন্সরের তার/সংযোগ পরীক্ষা করুন।', meta));
      } else if (b.status === 'normal' && a.status !== 'normal') {
        out.push(mkAlert('info', `${p.name} back to normal`, `${p.nameBn} স্বাভাবিকে ফিরেছে`,
          `${p.name} reading returned to the reference range (${b.value} ${p.unit}).`,
          `${p.name} রিডিং রেফারেন্স সীমায় ফিরেছে (${b.value} ${p.unit})।`,
          'Continue routine monitoring.',
          'নিয়মিত পর্যবেক্ষণ চালিয়ে যান।', meta));
      }
    }
  }

  // Tank leakage edge
  if (!prev.tank.leakage && next.tank.leakage) {
    out.push(mkAlert('critical', 'Water leakage detected', 'পানির লিক শনাক্ত',
      'Leakage detector triggered — water may be escaping from the tank or pipes.',
      'লিক ডিটেক্টর সক্রিয় — ট্যাংক বা পাইপ থেকে পানি বেরিয়ে যেতে পারে।',
      'Inspect tank, fittings and pipes immediately. Check water level trend.',
      'ট্যাংক, ফিটিং ও পাইপ অবিলম্বে পরিদর্শন করুন। পানির স্তরের প্রবণতা দেখুন।',
      { paramId: 'leak' }));
  }
  if (prev.tank.leakage && !next.tank.leakage) {
    out.push(mkAlert('info', 'Leakage resolved', 'লিক সমাধান হয়েছে',
      'Leakage indicator cleared in the simulation.',
      'সিমুলেশনে লিক সূচক পরিষ্কার হয়েছে।',
      'Verify the repair physically before relying on the tank.',
      'ট্যাংকের উপর নির্ভর করার আগে মেরামত শারীরিকভাবে যাচাই করুন।', { paramId: 'leak' }));
  }

  // Device edges
  const devEdges: Array<[keyof DeviceState, string, string, string, string, string, string]> = [
    ['esp32', 'ESP32 controller went offline', 'ESP32 কন্ট্রোলার অফলাইন', 'Virtual ESP32 stopped — all sensor sampling and transmission halted.', 'ভার্চুয়াল ESP32 বন্ধ — সব সেন্সর স্যাম্পলিং ও ট্রান্সমিশন বন্ধ।', 'Power-cycle the ESP32 in the hardware simulator.', 'হার্ডওয়্যার সিমুলেটরে ESP32 রিস্টার্ট করুন।'],
    ['wifi', 'Wi-Fi disconnected', 'ওয়াই-ফাই সংযোগ বিচ্ছিন্ন', 'ESP32 cannot reach the cloud — readings are not being transmitted.', 'ESP32 ক্লাউডে পৌঁছাতে পারছে না — রিডিং পাঠানো হচ্ছে না।', 'Check the router and reconnect Wi-Fi.', 'রাউটার পরীক্ষা করে ওয়াই-ফাই পুনরায় সংযুক্ত করুন।'],
    ['cloud', 'Cloud sync failure', 'ক্লাউড সিঙ্ক ব্যর্থ', 'Dashboard is not receiving the latest simulated readings.', 'ড্যাশবোর্ডে সর্বশেষ সিমুলেটেড রিডিং আসছে না।', 'Restore cloud connectivity and verify synchronization.', 'ক্লাউড সংযোগ পুনরুদ্ধার করে সিঙ্ক যাচাই করুন।'],
  ];
  for (const [key, t, tb, m, mb, r, rb] of devEdges) {
    const was = prev.devices[key] as boolean;
    const is = next.devices[key] as boolean;
    if (was && !is) out.push(mkAlert(key === 'cloud' ? 'warning' : 'critical', t, tb, m, mb, r, rb));
  }

  // Test module edges
  (['arsenic', 'microbial'] as const).forEach((id) => {
    const a = prev.tests[id].status;
    const b = next.tests[id].status;
    const name = next.tests[id].name;
    if (a !== b) {
      if (b === 'positive') {
        out.push(mkAlert('critical', `${name}: POSITIVE (Simulated)`, `${next.tests[id].nameBn}: পজিটিভ (সিমুলেটেড)`,
          `Simulated ${id} test returned a positive result. This is a SIMULATED result — laboratory verification is essential.`,
          `সিমুলেটেড ${id} পরীক্ষা পজিটিভ এসেছে। এটি সিমুলেটেড ফলাফল — ল্যাবরেটরি যাচাই অপরিহার্য।`,
          'Stop drinking this water. Collect a sample and send it to an accredited laboratory. Do NOT assume boiling removes arsenic/heavy metals.',
          'এই পানি পান করা বন্ধ করুন। নমুনা সংগ্রহ করে স্বীকৃত ল্যাবে পাঠান। মনে রাখবেন: ফুটানো আর্সেনিক/ভারী ধাতু দূর করে না।',
          { paramId: id }));
      } else if (b === 'negative') {
        out.push(mkAlert('info', `${name}: Negative (Simulated)`, `${next.tests[id].nameBn}: নেগেটিভ (সিমুলেটেড)`,
          `Simulated ${id} test returned negative. Routine monitoring should continue.`,
          `সিমুলেটেড ${id} পরীক্ষা নেগেটিভ এসেছে। নিয়মিত পর্যবেক্ষণ চালিয়ে যান।`,
          'Schedule periodic re-testing as part of routine tank maintenance.',
          'নিয়মিত ট্যাংক রক্ষণাবেক্ষণের অংশ হিসেবে পর্যায়ক্রমিক পুনরায় পরীক্ষা নির্ধারণ করুন।', { paramId: id }));
      } else if (b === 'pending') {
        out.push(mkAlert('info', `${name}: test running`, `${next.tests[id].nameBn}: পরীক্ষা চলছে`,
          `A simulated ${id} test is in progress.`,
          `সিমুলেটেড ${id} পরীক্ষা চলছে।`, 'Wait for the result; do not draw conclusions yet.', 'ফলাফলের জন্য অপেক্ষা করুন; এখনো সিদ্ধান্ত নেবেন না।', { paramId: id }));
      } else if (b === 'lab_required') {
        out.push(mkAlert('warning', `${name}: lab verification required`, `${next.tests[id].nameBn}: ল্যাব যাচাই প্রয়োজন`,
          `The simulated ${id} test is inconclusive and needs laboratory confirmation.`,
          `সিমুলেটেড ${id} পরীক্ষা অনিশ্চিত এবং ল্যাবরেটরি নিশ্চিতকরণ প্রয়োজন।`,
          'Send a water sample to an accredited laboratory.', 'স্বীকৃত ল্যাবে পানির নমুনা পাঠান।', { paramId: id }));
      }
    }
  });

  return out.slice(0, 20);
}

// ─── Context ───────────────────────────────────────────────────────────────

interface SimApi {
  state: SimState;
  overall: OverallStatus;
  drinking: ReturnType<typeof getDrinkingSafety>;
  setParamValue: (id: string, value: number) => void;
  setSensorConnected: (id: string, connected: boolean) => void;
  setDevice: (key: 'esp32' | 'wifi' | 'cloud', on: boolean) => void;
  setTestStatus: (id: 'arsenic' | 'microbial', status: TestStatus) => void;
  runScenario: (id: string) => void;
  reset: () => void;
  acknowledgeAlert: (id: string) => void;
  acknowledgeAll: () => void;
  clearAcknowledged: () => void;
  activeAlerts: Alert[];
  historyFor: (rangeMs: number) => HistoryPoint[];
  recordWaterTest: () => void;
}

const Ctx = createContext<SimApi | null>(null);

function loadState(): SimState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SimState;
      if (parsed && parsed.readings && parsed.devices) {
        // merge with defaults in case schema evolved
        const d = defaultState();
        return {
          ...d,
          ...parsed,
          readings: { ...d.readings, ...parsed.readings },
          tests: { ...d.tests, ...parsed.tests },
          devices: { ...d.devices, ...parsed.devices },
          tank: { ...d.tank, ...parsed.tank },
          history: (parsed.history?.length ? parsed.history : d.history).slice(-HISTORY_CAP),
        };
      }
    }
  } catch {
    /* corrupted storage — fall through */
  }
  return defaultState();
}

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SimState>(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // persist (debounced-ish: on every change is fine for this size)
  useEffect(() => {
    try {
      const slim = { ...state, history: state.history.slice(-1500) };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      /* storage full — ignore */
    }
  }, [state]);

  const update = useCallback((mutate: (s: SimState) => SimState) => {
    setState((prev) => {
      const next = mutate(prev);
      const newAlerts = diffAlerts(prev, next);
      if (newAlerts.length) {
        next.alerts = [...prev.alerts, ...newAlerts].slice(-200);
      }
      return next;
    });
  }, []);

  // ── live simulation tick ──
  useEffect(() => {
    const id = setInterval(() => {
      setState((prev) => {
        const now = Date.now();
        const d = prev.devices;
        const active = d.esp32 && d.wifi;
        const readings = { ...prev.readings };
        for (const p of PARAMS) {
          const r = readings[p.id];
          if (!r || !r.connected || !active) continue;
          let v = r.value;
          if (p.id === 'level') {
            // level responds to tank flows, not random noise
            const t = prev.tank;
            if (t.leakage) v -= 0.4;
            else if (t.inflow && !t.outflow) v += 0.15;
            else if (t.outflow && !t.inflow) v -= 0.25;
            else v += (Math.random() - 0.5) * 0.3;
          } else if (p.id === 'flow') {
            v += (Math.random() - 0.5) * 0.6;
            if (prev.tank.outflow) v = Math.max(v, 3);
          } else if (p.id === 'temperature') {
            v += (Math.random() - 0.5) * 0.15;
          } else {
            v += (Math.random() - 0.5) * p.step * 0.5;
          }
          v = Math.min(p.max, Math.max(p.min, v));
          readings[p.id] = { ...r, value: +v.toFixed(p.decimals || 0), status: classify(p, v), lastUpdate: now };
        }
        // sync tank.levelPercent with level reading
        const lvl = readings.level?.value ?? prev.tank.levelPercent;
        const tank = { ...prev.tank, levelPercent: Math.round(Math.min(100, Math.max(0, lvl))) };
        const history = [
          ...prev.history,
          {
            t: now,
            values: Object.fromEntries(
              Object.entries(readings).map(([k, r]) => [k, r.connected && active ? r.value : null]),
            ),
          },
        ].slice(-HISTORY_CAP);
        return {
          ...prev,
          readings,
          tank,
          history,
          devices: {
            ...prev.devices,
            lastTransmission: active ? now : prev.devices.lastTransmission,
            transmissionCount: prev.devices.transmissionCount + (active ? 1 : 0),
          },
        };
      });
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // ── actions ──
  const setParamValue = useCallback((id: string, value: number) => {
    const p = PARAM_MAP[id];
    if (!p) return;
    update((s) => {
      const r = s.readings[id];
      const clamped = Math.min(p.max, Math.max(p.min, value));
      const readings = {
        ...s.readings,
        [id]: { ...r, value: clamped, status: r.connected ? classify(p, clamped) : 'offline' as const, lastUpdate: Date.now() },
      };
      const tank = id === 'level' ? { ...s.tank, levelPercent: Math.round(clamped) } : s.tank;
      const history = [
        ...s.history,
        { t: Date.now(), values: { ...Object.fromEntries(Object.entries(readings).map(([k, x]) => [k, x.connected ? x.value : null])), } },
      ].slice(-HISTORY_CAP);
      return { ...s, readings, tank, history };
    });
  }, [update]);

  const setSensorConnected = useCallback((id: string, connected: boolean) => {
    update((s) => {
      const r = s.readings[id];
      if (!r) return s;
      const p = PARAM_MAP[id];
      return {
        ...s,
        readings: {
          ...s.readings,
          [id]: { ...r, connected, status: connected ? classify(p, r.value) : 'offline' },
        },
      };
    });
  }, [update]);

  const setDevice = useCallback((key: 'esp32' | 'wifi' | 'cloud', on: boolean) => {
    update((s) => {
      const devices = { ...s.devices, [key]: on };
      // readings freeze when ESP32 or Wi-Fi is down
      const active = devices.esp32 && devices.wifi;
      const readings = { ...s.readings };
      for (const p of PARAMS) {
        const r = readings[p.id];
        readings[p.id] = { ...r, status: r.connected && active ? classify(p, r.value) : (!active ? ('offline' as const) : r.status) };
      }
      return { ...s, devices, readings };
    });
  }, [update]);

  const setTestStatus = useCallback((id: 'arsenic' | 'microbial', status: TestStatus) => {
    update((s) => {
      const label =
        status === 'negative' ? 'Negative (Simulated)'
        : status === 'positive' ? 'Positive (Simulated)'
        : status === 'pending' ? 'Testing…'
        : status === 'lab_required' ? 'Lab Verification Required'
        : null;
      return {
        ...s,
        tests: {
          ...s.tests,
          [id]: { ...s.tests[id], status, resultLabel: label, lastTest: status === 'not_tested' ? null : Date.now() },
        },
      };
    });
  }, [update]);

  const runScenario = useCallback((id: string) => {
    const sc = SCENARIOS.find((x) => x.id === id);
    if (!sc) return;
    update((s) => {
      const patch = sc.apply(s);
      // recompute statuses for patched readings
      const readings = { ...s.readings, ...(patch.readings ?? {}) };
      for (const p of PARAMS) {
        const r = readings[p.id];
        if (r) readings[p.id] = { ...r, status: r.connected ? classify(p, r.value) : 'offline' };
      }
      return {
        ...s,
        ...patch,
        readings,
        alerts: s.alerts,
      };
    });
  }, [update]);

  const reset = useCallback(() => {
    update(() => {
      const d = defaultState();
      // keep history so charts remain meaningful, append a reset marker point
      return { ...d, history: [...stateRef.current.history.slice(-200), ...d.history.slice(-50)], alerts: [] };
    });
  }, [update]);

  const acknowledgeAlert = useCallback((id: string) => {
    setState((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)) }));
  }, []);

  const acknowledgeAll = useCallback(() => {
    setState((s) => ({ ...s, alerts: s.alerts.map((a) => ({ ...a, acknowledged: true })) }));
  }, []);

  const clearAcknowledged = useCallback(() => {
    setState((s) => ({ ...s, alerts: s.alerts.filter((a) => !a.acknowledged).slice(-100) }));
  }, []);

  const activeAlerts = useMemo(() => state.alerts.filter((a) => !a.acknowledged).reverse(), [state.alerts]);
  const overall = useMemo(() => getOverallStatus(state), [state]);
  const drinking = useMemo(() => getDrinkingSafety(state), [state]);

  const historyFor = useCallback((rangeMs: number) => {
    const cutoff = Date.now() - rangeMs;
    return state.history.filter((p) => p.t >= cutoff);
  }, [state.history]);

  const recordWaterTest = useCallback(() => {
    setState((s) => {
      const report = {
        id: `report-${Date.now()}`,
        timestamp: Date.now(),
        overall: getOverallStatus(s),
        readings: s.readings,
        tests: s.tests,
        tankLevel: s.tank.levelPercent,
      };
      return { ...s, lastTestAt: Date.now(), reports: [report, ...s.reports].slice(0, 30) };
    });
  }, []);

  const api: SimApi = {
    state, overall, drinking,
    setParamValue, setSensorConnected, setDevice, setTestStatus,
    runScenario, reset, acknowledgeAlert, acknowledgeAll, clearAcknowledged,
    activeAlerts, historyFor, recordWaterTest,
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSim(): SimApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSim must be used inside SimulationProvider');
  return ctx;
}
