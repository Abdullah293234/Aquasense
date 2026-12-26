// ─── AquaSense shared types ────────────────────────────────────────────────

export type ParamStatus = 'normal' | 'warning' | 'risk' | 'offline';
export type OverallStatus =
  | 'normal'
  | 'warning'
  | 'risk'
  | 'lab_required'
  | 'offline';

export type TestStatus =
  | 'not_tested'
  | 'pending'
  | 'negative'
  | 'positive'
  | 'lab_required';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface ParamDef {
  id: string;
  name: string;
  nameBn: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  // inclusive [goodMin, goodMax]; outside but within [warnMin,warnMax] => warning; else risk
  goodMin: number;
  goodMax: number;
  warnMin: number;
  warnMax: number;
  decimals: number;
  description: string;
  descriptionBn: string;
}

export interface SensorReading {
  paramId: string;
  value: number;
  status: ParamStatus;
  connected: boolean;
  lastUpdate: number;
}

export interface TestModule {
  id: 'arsenic' | 'microbial';
  name: string;
  nameBn: string;
  status: TestStatus;
  resultLabel: string | null;
  lastTest: number | null;
  description: string;
  descriptionBn: string;
}

export interface DeviceState {
  esp32: boolean;
  wifi: boolean;
  cloud: boolean;
  lastTransmission: number | null;
  transmissionCount: number;
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  titleBn: string;
  paramId?: string;
  value?: number;
  unit?: string;
  message: string;
  messageBn: string;
  recommendation: string;
  recommendationBn: string;
  timestamp: number;
  acknowledged: boolean;
}

export interface HistoryPoint {
  t: number;
  values: Record<string, number | null>;
}

export interface TestReport {
  id: string;
  timestamp: number;
  overall: OverallStatus;
  readings: Record<string, SensorReading>;
  tests: Record<'arsenic' | 'microbial', TestModule>;
  tankLevel: number;
}

export interface SimState {
  readings: Record<string, SensorReading>;
  tank: {
    capacityLiters: number;
    levelPercent: number; // 0-100
    inflow: boolean;
    outflow: boolean;
    leakage: boolean;
  };
  devices: DeviceState;
  tests: Record<'arsenic' | 'microbial', TestModule>;
  alerts: Alert[];
  history: HistoryPoint[];
  startedAt: number;
  scenarioName: string | null;
  lastTestAt: number | null;
  reports: TestReport[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  lang: 'en' | 'bn';
  timestamp: number;
}
