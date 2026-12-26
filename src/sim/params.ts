import type { ParamDef, ParamStatus } from '../types';

// Parameter definitions with reference guideline ranges.
// Sources: WHO GDWQ (pH 6.5–8.5), BIS IS 10500, typical household sensor ranges.
// These are reference points for a SIMULATED screening system — not proof of potability.

export const PARAMS: ParamDef[] = [
  {
    id: 'ph',
    name: 'pH',
    nameBn: 'পিএইচ',
    unit: '',
    min: 0,
    max: 14,
    step: 0.1,
    goodMin: 6.5,
    goodMax: 8.5,
    warnMin: 6.0,
    warnMax: 9.0,
    decimals: 1,
    description:
      'Measures acidity/alkalinity. WHO drinking-water guideline: 6.5–8.5. Outside this range water may corrode pipes or taste unpleasant.',
    descriptionBn:
      'পানির অম্লীয়তা/ক্ষারীয়তা মাপে। WHO : 6.5–8.5। এই সীমার বাইরে পানি নল/পাইপ ক্ষয় করতে বা স্বাদ খারাপ করতে পারে।',
  },
  {
    id: 'tds',
    name: 'TDS',
    nameBn: 'টিডিএস',
    unit: 'mg/L',
    min: 0,
    max: 2000,
    step: 10,
    goodMin: 50,
    goodMax: 500,
    warnMin: 0,
    warnMax: 1000,
    decimals: 0,
    description:
      'Total Dissolved Solids — total concentration of dissolved minerals/salts. BIS IS 10500 aesthetic guideline: ≤500 mg/L. High TDS alone does not prove water is unsafe.',
    descriptionBn:
      'মোট দ্রবীভূত কঠিন পদার্থ — পানিতে দ্রবীভূত খনিজ/লবণের মোট ঘনত্ব। উচ্চ TDS একাই পানির অনিরাপদতা প্রমাণ করে না।',
  },
  {
    id: 'turbidity',
    name: 'Turbidity',
    nameBn: 'টার্বিডিটি',
    unit: 'NTU',
    min: 0,
    max: 100,
    step: 0.5,
    goodMin: 0,
    goodMax: 1.0,
    warnMin: 0,
    warnMax: 5.0,
    decimals: 1,
    description:
      'Cloudiness caused by suspended particles. WHO guideline: ≤5 NTU (preferably ≤1). High turbidity can shield microbes and indicate runoff or tank sediment.',
    descriptionBn:
      'সাসপেন্ডেড কণার কারণে পানি ঘোলা হওয়া। উচ্চ টার্বিডিটি অণুজীব লুকাতে পারে এবং ট্যাংক পলির ইঙ্গিত দিতে পারে।',
  },
  {
    id: 'temperature',
    name: 'Temperature',
    nameBn: 'তাপমাত্রা',
    unit: '°C',
    min: 0,
    max: 50,
    step: 0.5,
    goodMin: 10,
    goodMax: 30,
    warnMin: 5,
    warnMax: 40,
    decimals: 1,
    description:
      'Water temperature affects microbial growth and sensor accuracy. Very warm stored water can encourage bacterial growth; very cold water may indicate supply issues.',
    descriptionBn:
      'পানির তাপমাত্রা অণুজীবের বংশবিস্তার ও সেন্সর নির্ভুলতাকে প্রভাবিত করে। গরম সঞ্চিত পানি ব্যাকটেরিয়া বাড়তে সাহায্য করতে পারে।',
  },
  {
    id: 'ec',
    name: 'Conductivity',
    nameBn: 'বৈদ্যুতিক পরিবাহিতা',
    unit: 'µS/cm',
    min: 0,
    max: 5000,
    step: 10,
    goodMin: 100,
    goodMax: 1500,
    warnMin: 50,
    warnMax: 3000,
    decimals: 0,
    description:
      'Electrical conductivity correlates with dissolved ions (salts/minerals). It is a general water-quality indicator, not a specific contaminant test.',
    descriptionBn:
      'বৈদ্যুতিক পরিবাহিতা দ্রবীভূত আয়ন (লবণ/খনিজ) এর সাথে সম্পর্কিত। এটি সাধারণ মানের নির্দেশক, নির্দিষ্ট দূষক পরীক্ষা নয়।',
  },
  {
    id: 'do',
    name: 'Dissolved Oxygen',
    nameBn: 'দ্রবীভূত অক্সিজেন',
    unit: 'mg/L',
    min: 0,
    max: 15,
    step: 0.1,
    goodMin: 5,
    goodMax: 12,
    warnMin: 2,
    warnMax: 14,
    decimals: 1,
    description:
      'DO indicates water freshness/aeration. Low DO may suggest stagnation or organic pollution; it is not a drinking-water safety parameter by itself.',
    descriptionBn:
      'DO পানির নতুনতা/বাতাসমুক্তির ইঙ্গিত দেয়। কম DO স্থবিরতা বা জৈব দূষণের ইঙ্গিত হতে পারে; এটি নিজে পানীয় নিরাপত্তার মাপকাঠি নয়।',
  },
  {
    id: 'level',
    name: 'Water Level',
    nameBn: 'পানির স্তর',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
    goodMin: 25,
    goodMax: 95,
    warnMin: 10,
    warnMax: 100,
    decimals: 0,
    description:
      'Tank water level measured by ultrasonic/float sensor. Low level can cause pump dry-run; near-full reduces air gap and increases contamination risk.',
    descriptionBn:
      'আল্ট্রাসনিক/ফ্লোট সেন্সর দিয়ে ট্যাংকের পানির স্তর। কম স্তরে পাম্প শুষ্ক চলতে পারে; প্রায় ভরা ট্যাংকে বাতাসের ফাঁক কমে দূষণ ঝুঁকি বাড়ে।',
  },
  {
    id: 'flow',
    name: 'Flow Rate',
    nameBn: 'প্রবাহ হার',
    unit: 'L/min',
    min: 0,
    max: 30,
    step: 0.5,
    goodMin: 0,
    goodMax: 15,
    warnMin: 0,
    warnMax: 25,
    decimals: 1,
    description:
      'Simulated water flow through the outlet. Sudden flow changes can indicate usage patterns, leaks, or supply interruption.',
    descriptionBn:
      'আউটলেটে সিমুলেটেড পানির প্রবাহ। হঠাৎ পরিবর্তন ব্যবহার, লিক বা সরবরাহ ব্যাহত হওয়ার ইঙ্গিত হতে পারে।',
  },
];

export const PARAM_MAP: Record<string, ParamDef> = Object.fromEntries(
  PARAMS.map((p) => [p.id, p]),
);

export function classify(p: ParamDef, value: number): ParamStatus {
  if (value >= p.goodMin && value <= p.goodMax) return 'normal';
  if (value >= p.warnMin && value <= p.warnMax) return 'warning';
  return 'risk';
}

export const STATUS_META: Record<
  ParamStatus | 'offline',
  { label: string; labelBn: string; color: string; bg: string; dot: string }
> = {
  normal: {
    label: 'Normal',
    labelBn: 'স্বাভাবিক',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  warning: {
    label: 'Warning',
    labelBn: 'সতর্কতা',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
    dot: 'bg-amber-500',
  },
  risk: {
    label: 'Potential Risk',
    labelBn: 'সম্ভাব্য ঝুঁকি',
    color: 'text-red-700',
    bg: 'bg-red-50 border-red-200',
    dot: 'bg-red-500',
  },
  offline: {
    label: 'Offline',
    labelBn: 'অফলাইন',
    color: 'text-slate-500',
    bg: 'bg-slate-100 border-slate-200',
    dot: 'bg-slate-400',
  },
};

export const OVERALL_META: Record<
  import('../types').OverallStatus,
  { label: string; labelBn: string; color: string; bg: string; ring: string; desc: string }
> = {
  normal: {
    label: 'Normal Indicator',
    labelBn: 'স্বাভাবিক সূচক',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50 border-emerald-300',
    ring: 'ring-emerald-200',
    desc: 'All simulated readings are within reference ranges. This is a screening indicator only — it is not a drinking-water safety certificate.',
  },
  warning: {
    label: 'Warning',
    labelBn: 'সতর্কতা',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-300',
    ring: 'ring-amber-200',
    desc: 'One or more readings are outside preferred ranges. Investigate the cause and consider re-testing.',
  },
  risk: {
    label: 'Potential Risk',
    labelBn: 'সম্ভাব্য ঝুঁকি',
    color: 'text-red-700',
    bg: 'bg-red-50 border-red-300',
    ring: 'ring-red-200',
    desc: 'Readings are significantly abnormal. Avoid relying on this water for drinking until investigated.',
  },
  lab_required: {
    label: 'Laboratory Verification Required',
    labelBn: 'ল্যাবরেটরি যাচাই প্রয়োজন',
    color: 'text-violet-700',
    bg: 'bg-violet-50 border-violet-300',
    ring: 'ring-violet-200',
    desc: 'A specialized test indicates a potential contaminant, or routine sensors cannot confirm water safety. Professional laboratory testing is required.',
  },
  offline: {
    label: 'Offline',
    labelBn: 'অফলাইন',
    color: 'text-slate-600',
    bg: 'bg-slate-100 border-slate-300',
    ring: 'ring-slate-200',
    desc: 'One or more system components are disconnected. Current water status cannot be fully determined.',
  },
};
