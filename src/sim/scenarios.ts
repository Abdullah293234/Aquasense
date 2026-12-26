import type { SimState, TestStatus } from '../types';
import { PARAMS } from './params';

export interface Scenario {
  id: string;
  name: string;
  nameBn: string;
  description: string;
  apply: (base: SimState) => Partial<SimState>;
}

const NORMAL_VALUES: Record<string, number> = {
  ph: 7.2, tds: 220, turbidity: 0.4, temperature: 26, ec: 480, do: 7.5,
  level: 72, flow: 4.2,
};

function readingsWith(values: Record<string, number>, disconnected: string[] = []) {
  const now = Date.now();
  return Object.fromEntries(
    PARAMS.map((p) => [
      p.id,
      {
        paramId: p.id,
        value: values[p.id] ?? NORMAL_VALUES[p.id] ?? p.goodMin,
        status: 'normal' as const,
        connected: !disconnected.includes(p.id),
        lastUpdate: now,
      },
    ]),
  );
}

const testModule = (status: TestStatus, label: string | null) => ({
  status,
  resultLabel: label,
  lastTest: status === 'not_tested' ? null : Date.now(),
});

export const SCENARIOS: Scenario[] = [
  {
    id: 'normal',
    name: 'Normal Water',
    nameBn: 'স্বাভাবিক পানি',
    description: 'All readings within reference ranges; both lab tests negative.',
    apply: () => ({
      readings: readingsWith(NORMAL_VALUES),
      tank: { capacityLiters: 1000, levelPercent: 72, inflow: true, outflow: false, leakage: false },
      devices: { esp32: true, wifi: true, cloud: true, lastTransmission: Date.now(), transmissionCount: 0 },
      tests: {
        arsenic: { ...testModule('negative', 'Negative (Simulated)'), id: 'arsenic', name: 'Arsenic Detection', nameBn: 'আর্সেনিক সনাক্তকরণ', description: '', descriptionBn: '' },
        microbial: { ...testModule('negative', 'Negative (Simulated)'), id: 'microbial', name: 'Microbial Test', nameBn: 'অণুজীব পরীক্ষা', description: '', descriptionBn: '' },
      },
      scenarioName: 'Normal Water',
    }),
  },
  {
    id: 'turbidity',
    name: 'High Turbidity',
    nameBn: 'উচ্চ টার্বিডিটি',
    description: 'Cloudy water — possible sediment disturbance or runoff.',
    apply: (base) => ({
      readings: { ...base.readings, turbidity: { ...base.readings.turbidity, value: 18.5, status: 'risk', connected: true } },
      scenarioName: 'High Turbidity',
    }),
  },
  {
    id: 'ph',
    name: 'Abnormal pH',
    nameBn: 'অস্বাভাবিক পিএইচ',
    description: 'pH drops to 4.5 — strongly acidic, corrosive water.',
    apply: (base) => ({
      readings: { ...base.readings, ph: { ...base.readings.ph, value: 4.5, status: 'risk', connected: true } },
      scenarioName: 'Abnormal pH',
    }),
  },
  {
    id: 'tds',
    name: 'High TDS',
    nameBn: 'উচ্চ টিডিএস',
    description: 'Dissolved solids spike — possible contamination or salt ingress.',
    apply: (base) => ({
      readings: { ...base.readings, tds: { ...base.readings.tds, value: 1450, status: 'risk', connected: true }, ec: { ...base.readings.ec, value: 2900, status: 'risk', connected: true } },
      scenarioName: 'High TDS',
    }),
  },
  {
    id: 'leakage',
    name: 'Water Leakage',
    nameBn: 'পানির লিক',
    description: 'Leak detector triggered; tank level dropping unexpectedly.',
    apply: (base) => ({
      tank: { ...base.tank, leakage: true, levelPercent: Math.max(5, base.tank.levelPercent - 18) },
      scenarioName: 'Water Leakage',
    }),
  },
  {
    id: 'lowlevel',
    name: 'Low Water Level',
    nameBn: 'কম পানির স্তর',
    description: 'Tank nearly empty — pump dry-run and stagnation risk.',
    apply: (base) => ({
      readings: { ...base.readings, level: { ...base.readings.level, value: 8, status: 'risk', connected: true } },
      tank: { ...base.tank, levelPercent: 8, inflow: false },
      scenarioName: 'Low Water Level',
    }),
  },
  {
    id: 'arsenic',
    name: 'Arsenic Positive Test',
    nameBn: 'আর্সেনিক পজিটিভ পরীক্ষা',
    description: 'Simulated specialized arsenic test returns POSITIVE — lab verification required.',
    apply: (base) => ({
      tests: {
        ...base.tests,
        arsenic: { ...base.tests.arsenic, status: 'positive' as TestStatus, resultLabel: 'Positive (Simulated)', lastTest: Date.now() },
      },
      scenarioName: 'Arsenic Positive',
    }),
  },
  {
    id: 'microbial',
    name: 'Microbial Positive Test',
    nameBn: 'অণুজীব পজিটিভ পরীক্ষা',
    description: 'Simulated microbiological test returns POSITIVE — boiling may reduce risk but lab confirmation needed.',
    apply: (base) => ({
      tests: {
        ...base.tests,
        microbial: { ...base.tests.microbial, status: 'positive' as TestStatus, resultLabel: 'Positive (Simulated)', lastTest: Date.now() },
      },
      scenarioName: 'Microbial Positive',
    }),
  },
  {
    id: 'multi',
    name: 'Multiple Contamination Indicators',
    nameBn: 'একাধিক দূষণ সূচক',
    description: 'High turbidity + high TDS + low DO — combined stress on water quality.',
    apply: (base) => ({
      readings: {
        ...base.readings,
        turbidity: { ...base.readings.turbidity, value: 22, status: 'risk', connected: true },
        tds: { ...base.readings.tds, value: 980, status: 'warning', connected: true },
        do: { ...base.readings.do, value: 1.8, status: 'risk', connected: true },
        temperature: { ...base.readings.temperature, value: 34, status: 'warning', connected: true },
      },
      scenarioName: 'Multiple Contamination Indicators',
    }),
  },
  {
    id: 'sensor_off',
    name: 'Sensor Disconnection',
    nameBn: 'সেন্সর সংযোগ বিচ্ছিন্ন',
    description: 'pH and turbidity sensors go offline — readings freeze.',
    apply: (base) => ({
      readings: {
        ...base.readings,
        ph: { ...base.readings.ph, connected: false, status: 'offline' },
        turbidity: { ...base.readings.turbidity, connected: false, status: 'offline' },
      },
      scenarioName: 'Sensor Disconnection',
    }),
  },
  {
    id: 'esp32_off',
    name: 'ESP32 Offline',
    nameBn: 'ইএসপি৩২ অফলাইন',
    description: 'Virtual ESP32 powered down — all sensor readings stop.',
    apply: (base) => ({
      devices: { ...base.devices, esp32: false },
      scenarioName: 'ESP32 Offline',
    }),
  },
  {
    id: 'wifi_fail',
    name: 'Wi-Fi Connection Failure',
    nameBn: 'ওয়াই-ফাই সংযোগ ব্যর্থ',
    description: 'Wi-Fi drops — ESP32 keeps sampling but cannot transmit to cloud.',
    apply: (base) => ({
      devices: { ...base.devices, wifi: false, cloud: false },
      scenarioName: 'Wi-Fi Failure',
    }),
  },
];
