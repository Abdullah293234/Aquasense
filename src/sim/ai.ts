import type { SimState } from '../types';
import { PARAM_MAP } from './params';
import { getDrinkingSafety, getOverallStatus } from './engine';

export type Lang = 'en' | 'bn';

const t = (en: string, bn: string, lang: Lang) => (lang === 'bn' ? bn : en);

// Intent matching keywords (lowercased)
const KEYWORDS: Record<string, string[]> = {
  drinking: ['drink', 'drinking', 'safe to drink', 'potable', 'পান', 'পানীয়', 'খাওয়ার পানি', 'safe'],
  boil: ['boil', 'boiling', 'ফুট', 'ফোটানো'],
  arsenic: ['arsenic', 'আর্সেনিক'],
  microbial: ['microbial', 'bacteria', 'bacterial', 'germ', 'coliform', 'অণুজীব', 'ব্যাকটেরিয়া', 'জGut'],
  leakage: ['leak', 'leakage', 'lick', 'লিক'],
  bath: ['bath', 'bathing', 'shower', 'স্নান'],
  cook: ['cook', 'cooking', 'রান্না'],
  clean: ['clean', 'safety', 'safe', 'নিরাপদ', 'পরিষ্কার', 'সেফ'],
  ph: ['ph', 'পিএইচ', 'পিল'],
  tds: ['tds', 'টিডিএস'],
  turbidity: ['turbidity', 'cloudy', 'hazy', 'mud', 'টার্বিডিটি', 'ঘোলা', 'মাটি'],
  temperature: ['temperature', 'hot', 'cold', 'তাপমাত্রা', 'গরম', 'ঠান্ডা'],
  ec: ['conductivity', 'ec', 'পরিবাহিতা'],
  do: ['dissolved oxygen', 'do', 'oxygen', 'দ্রবীভূত অক্সিজেন', 'অক্সিজেন'],
  level: ['level', 'low water', 'empty', 'স্তর', 'কম পানি'],
  flow: ['flow', 'প্রবাহ'],
  sensor: ['sensor', 'sensors', 'সেন্সর'],
  esp32: ['esp32', 'device', 'device', 'ডিভাইস'],
  report: ['report', 'result', 'results', 'রিপোর্ট', 'ফলাফল'],
  tank: ['tank', 'overflow', 'ট্যাংক'],
  lab: ['laboratory', 'lab test', 'test', 'ল্যাব', 'পরীক্ষা'],
  maintenance: ['maintenance', 'clean tank', 'رক্ষণাবেক্ষণ', 'পরিষ্কার'],
  hello: ['hello', 'hi', 'hey', 'সালাম', 'হ্যালো', 'আসসালাম'],
};

function has(q: string, key: string) {
  return (KEYWORDS[key] || []).some((k) => q.includes(k));
}

function paramStatusLine(state: SimState, id: string, lang: Lang): string {
  const r = state.readings[id];
  const p = PARAM_MAP[id];
  if (!r) return '';
  if (!r.connected) return t(`${p.name} sensor is currently disconnected — no live data.`, `${p.nameBn} সেন্সর বর্তমানে সংযোগ বিচ্ছিন্ন — লাইভ ডেটা নেই।`, lang);
  const st = r.status === 'normal' ? t('normal', 'স্বাভাবিক', lang) : r.status === 'warning' ? t('warning', 'সতর্কতা', lang) : t('outside safe range', 'নিরাপদ সীমার বাইরে', lang);
  return t(`${p.name}: ${r.value} ${p.unit} — ${st}. ${p.description}`, `${p.nameBn}: ${r.value} ${p.unit} — ${st}। ${p.descriptionBn}`, lang);
}

export function askAssistant(question: string, state: SimState, lang: Lang = 'en'): string {
  const q = question.toLowerCase();
  const d = getDrinkingSafety(state);
  const overall = getOverallStatus(state);

  // ── greetings ──
  if (has(q, 'hello')) {
    return t(
      `Hello! I'm AquaSense AI. I analyze your tank's SIMULATED sensor readings and specialized test results. Ask me things like "Is my water safe to drink?" or "Why is my TDS high?". Remember: I'm an assistant, not a laboratory — always confirm critical results with professional testing.`,
      `আসসালাম! আমি AquaSense AI। আমি আপনার ট্যাংকের সিমুলেটেড সেন্সর রিডিং ও বিশেষায়িত পরীক্ষার ফলাফল বিশ্লেষণ করি। জিজ্ঞেস করুন যেমন "আমার পানি কি পানীয় নিরাপদ?" বা "আমার TDS কেন বেশি?"। মনে রাখবেন: আমি সহকারী, ল্যাবরেটরি নয় — গুরুত্বপূর্ণ ফলাফল পেশাদার পরীক্ষায় নিশ্চিত করুন।`,
      lang,
    );
  }

  // ── drinking safety (highest priority) ──
  if (has(q, 'drinking') || has(q, 'clean') || has(q, 'safe')) {
    const parts: string[] = [];
    parts.push(
      t(`Based on the CURRENT SIMULATED readings: overall status is "${overall}".`, `বর্তমান সিমুলেটেড রিডিং অনুযায়ী: সামগ্রিক অবস্থা "${overall}"।`, lang),
    );
    // summarize abnormal params
    const abnormal = Object.values(state.readings).filter((r) => r.status !== 'normal' && r.connected);
    const offline = Object.values(state.readings).filter((r) => !r.connected);
    if (abnormal.length) {
      parts.push(
        t(`Abnormal parameters: ${abnormal.map((r) => `${PARAM_MAP[r.paramId].name} ${r.value} ${PARAM_MAP[r.paramId].unit} (${r.status})`).join(', ')}.`,
          `অস্বাভাবিক প্যারামিটার: ${abnormal.map((r) => `${PARAM_MAP[r.paramId].nameBn} ${r.value} ${PARAM_MAP[r.paramId].unit} (${r.status})`).join(', ')}।`, lang),
      );
    }
    if (offline.length) {
      parts.push(t(`${offline.length} sensor(s) are offline, so the picture is incomplete.`, `${offline.length}টি সেন্সর অফলাইন, তাই চিত্র অসম্পূর্ণ।`, lang));
    }
    parts.push(d.note);
    parts.push(
      t(`IMPORTANT: pH, TDS, EC, turbidity, temperature and dissolved oxygen CANNOT confirm drinking-water safety. Arsenic and microbial contamination require specialized tests. If results are unavailable or positive, do not drink this water until an accredited laboratory confirms it is safe.`,
        `গুরুত্বপূর্ণ: pH, TDS, EC, টার্বিডিটি, তাপমাত্রা ও দ্রবীভূত অক্সিজেন পানীয় নিরাপত্তা নিশ্চিত করতে পারে না। আর্সেনিক ও অণুজীব দূষণের জন্য বিশেষায়িত পরীক্ষা লাগে। ফলাফল না থাকলে বা পজিটিভ হলে স্বীকৃত ল্যাব নিশ্চিত না করা পর্যন্ত এই পানি পান করবেন না।`,
        lang),
    );
    if (has(q, 'boil') || state.tests.microbial.status === 'positive') {
      parts.push(
        t(`About boiling: bringing water to a rolling boil for at least 1 minute (3 minutes at high altitude) can reduce many microbes. HOWEVER, boiling does NOT remove arsenic, heavy metals, or dissolved chemicals — never rely on boiling alone if arsenic is a concern.`,
          `ফুটানো সম্পর্কে: পানি কমপক্ষে ১ মিনিট টগবগ করে ফুটালে অনেক অণুজীব কমে। তবে ফুটানো আর্সেনিক, ভারী ধাতু বা দ্রবীভূত রাসায়ায়নিক দূর করে না — আর্সেনিক নিয়ে উদ্বেগ থাকলে শুধু ফুটানোর ওপর নির্ভর করবেন না।`,
          lang),
      );
    }
    return parts.join('\n\n');
  }

  // ── arsenic ──
  if (has(q, 'arsenic')) {
    const a = state.tests.arsenic;
    return t(
      `Arsenic status (SIMULATED test): ${a.status}${a.resultLabel ? ` — ${a.resultLabel}` : ''}. ${a.description}\n\nArsenic is a serious concern in Bangladesh because it occurs naturally in groundwater. Ordinary pH/TDS/EC/turbidity sensors CANNOT detect it — it requires a specialized chemical test or laboratory analysis. ${a.status === 'positive' ? 'A positive simulated result means: stop drinking, collect a sample, and send it to an accredited lab immediately. Boiling does NOT remove arsenic.' : a.status === 'negative' ? 'A negative simulated result is reassuring but should be confirmed periodically by a laboratory.' : 'Until a test is performed, drinking-water safety regarding arsenic cannot be confirmed.'}`,
      `আর্সেনিক অবস্থা (সিমুলেটেড পরীক্ষা): ${a.status}${a.resultLabel ? ` — ${a.resultLabel}` : ''}। ${a.descriptionBn}\n\nবাংলাদেশে আর্সেনিক প্রকৃতিতে ভূগর্ভস্থ পানিতে পাওয়া যায় — এটি গুরুতর উদ্বেগের বিষয়। সাধারণ pH/TDS/EC/টার্বিডিটি সেন্সর এটি শনাক্ত করতে পারে না — বিশেষায়িত রাসায়নিক পরীক্ষা বা ল্যাবরেটরি বিশ্লেষণ লাগে। ${a.status === 'positive' ? 'পজিটিভ সিমুলেটেড ফলাফল মানে: পান করা বন্ধ করুন, নমুনা সংগ্রহ করে অবিলম্বে স্বীকৃত ল্যাবে পাঠান। ফুটানো আর্সেনিক দূর করে না।' : a.status === 'negative' ? 'নেগেটিভ সিমুলেটেড ফলাফল আশাব্যঞ্জক, তবে পর্যায়ক্রমিক ল্যাব নিশ্চিতকরণ ভালো।' : 'পরীক্ষা না হওয়া পর্যন্ত আর্সেনিকের ব্যাপারে পানীয় নিরাপত্তা নিশ্চিত করা যায় না।'}`,
      lang,
    );
  }

  // ── microbial ──
  if (has(q, 'microbial') || has(q, 'bacteria') || has(q, 'germ')) {
    const m = state.tests.microbial;
    return t(
      `Microbial status (SIMULATED test): ${m.status}${m.resultLabel ? ` — ${m.resultLabel}` : ''}. ${m.description}\n\nMicrobes (bacteria, viruses, parasites) cannot be detected by standard electronic sensors. They usually enter through contamination, damaged tank covers, or poor hygiene. ${m.status === 'positive' ? 'A positive simulated result means possible microbial contamination — boil water properly or use bottled/treated water until lab confirmation, and inspect the tank for contamination sources.' : 'Until tested, microbial safety is unconfirmed. Periodic microbiological testing is recommended for stored household water.'}`,
      `অণুজীব অবস্থা (সিমুলেটেড পরীক্ষা): ${m.status}${m.resultLabel ? ` — ${m.resultLabel}` : ''}। ${m.descriptionBn}\n\nঅণুজীব (ব্যাকটেরিয়া, ভাইরাস, পরজীবী) সাধারণ ইলেকট্রনিক সেন্সর দিয়ে ধরা যায় না। এগুলো দূষণ, ক্ষতিগ্রস্ত ট্যাংক ঢাকনা বা অপরিশোধিত জল থেকে ঢোকে। ${m.status === 'positive' ? 'পজিটিভ সিমুলেটেড ফলাফল মানে সম্ভাব্য অণুজীব দূষণ — ল্যাব নিশ্চিতকরণ পর্যন্ত পানি সঠিকভাবে ফুটিয়ে বা বোতলজাত/পরিশোধিত পানি ব্যবহার করুন, এবং ট্যাংকের দূষণ উৎস পরীক্ষা করুন।' : 'পরীক্ষা না হওয়া পর্যন্ত অণুজীব নিরাপত্তা অনিশ্চিত। সঞ্চিত ঘরোয়া পানির জন্য পর্যায়ক্রমিক অণুজীব পরীক্ষা প্রস্তাবিত।'}`,
      lang,
    );
  }

  // ── leakage ──
  if (has(q, 'leakage') || has(q, 'leak')) {
    const leaking = state.tank.leakage;
    return t(
      leaking
        ? `Your SIMULATED leakage detector is currently TRIGGERED. This suggests water may be escaping from the tank or connected pipes. Check: tank outlet valve, pipe joints, overflow pipe, and the tank base. A leak wastes water, lowers tank level, and can draw in contaminants. Turn off the supply if needed and inspect immediately.`
        : `Your SIMULATED leakage detector is currently clear. Leak detection matters because even small leaks waste water and can contaminate stored water. Keep checking joints and the tank base during routine maintenance.`,
      leaking
        ? `আপনার সিমুলেটেড লিক ডিটেক্টর বর্তমানে সক্রিয়। এর মানে ট্যাংক বা সংযুক্ত পাইপ থেকে পানি বেরিয়ে যেতে পারে। দেখুন: আউটলেট ভালভ, পাইপ জয়েন্ট, ওভারফ্লো পাইপ ও ট্যাংকের তলা। লিক পানি নষ্ট করে, স্তর কমায় এবং দূষক ঢুকতে দেয়। প্রয়োজনে সাপ্লাই বন্ধ করে অবিলম্বে পরিদর্শন করুন।`
        : `আপনার সিমুলেটেড লিক ডিটেক্টর বর্তমানে পরিষ্কার। লিক শনাক্তকরণ গুরুত্বপূর্ণ কারণ ছোট লিকও পানি নষ্ট করে ও সঞ্চিত পানি দূষিত করতে পারে। নিয়মিত রক্ষণাবেক্ষণে জয়েন্ট ও ট্যাংকের তলা দেখুন।`,
      lang,
    );
  }

  // ── bath / other uses ──
  if (has(q, 'bath')) {
    return t(
      `For bathing, the bar is lower than drinking but still matters: avoid water with extreme pH, high turbidity, or confirmed microbial contamination (skin irritation/infection risk). If microbial test is positive or water looks/ smells bad, use treated/bottled water for bathing small children or open wounds.`,
      `স্নানের জন্য পানীয়ের চেয়ে মান কম, তবু গুরুত্বপূর্ণ: চরম pH, উচ্চ টার্বিডিটি বা নিশ্চিত অণুজীব দূষণ এড়িয়ে চলুন (ত্বক জ্বালা/সংক্রমণ ঝুঁকি)। অণুজীব পরীক্ষা পজিটিভ বা পানি দেখতে/গন্ধে খারাপ লাগলে শিশু বা খোলা ক্ষত স্নানাতে পরিশোধিত/বোতলজাত পানি ব্যবহার করুন।`,
      lang,
    );
  }
  if (has(q, 'cook')) {
    return t(
      `For cooking, contaminants concentrate as water boils away — never cook with water you would not drink. If routine sensors look normal but arsenic/microbial tests are missing, use treated or boiled-then-cooled water for cooking, and get the water tested.`,
      `রান্নার জন্য: পানি ফুটলে দূষক ঘনীভূত হয় — যে পানি আপনি পান করতে চান না, সেটা দিয়ে রান্না করবেন না। রুটিন সেন্সর স্বাভাবিক মনে হলেও আর্সেনিক/অণুজীব পরীক্ষা না থাকলে রান্নায় পরিশোধিত বা ফুটিয়ে ঠান্ডা করা পানি ব্যবহার করুন এবং পানি পরীক্ষা করান।`,
      lang,
    );
  }

  // ── individual params ──
  const paramQ: Array<[string, string]> = [
    ['ph', 'ph'], ['tds', 'tds'], ['turbidity', 'turbidity'], ['temperature', 'temperature'],
    ['ec', 'ec'], ['do', 'do'], ['level', 'level'], ['flow', 'flow'],
  ];
  for (const [key, pid] of paramQ) {
    if (has(q, key)) {
      return `${paramStatusLine(state, pid, lang)}\n\n${t(
        `Reference context: ${PARAM_MAP[pid].description} Note: this is a SIMULATED reading for demonstration.`,
        `রেফারেন্স: ${PARAM_MAP[pid].descriptionBn} মনে রাখবেন: এটি demonstration-এর জন্য সিমুলেটেড রিডিং।`,
        lang,
      )}`;
    }
  }

  // ── sensors / devices ──
  if (has(q, 'sensor') || has(q, 'esp32') || has(q, 'device')) {
    const offline = Object.values(state.readings).filter((r) => !r.connected).map((r) => PARAM_MAP[r.paramId].name);
    const dev = state.devices;
    return t(
      `Device status (all SIMULATED): ESP32 ${dev.esp32 ? 'ON' : 'OFF'}, Wi-Fi ${dev.wifi ? 'connected' : 'disconnected'}, Cloud sync ${dev.cloud ? 'OK' : 'failing'}. Sensors reporting: ${8 - offline.length}/8${offline.length ? ` — offline: ${offline.join(', ')}` : ''}. If a sensor is offline its readings are frozen and cannot be trusted until reconnected.`,
      `ডিভাইস অবস্থা (সব সিমুলেটেড): ESP32 ${dev.esp32 ? 'চালু' : 'বন্ধ'}, ওয়াই-ফাই ${dev.wifi ? 'সংযুক্ত' : 'বিচ্ছিন্ন'}, ক্লাউড সিঙ্ক ${dev.cloud ? 'ঠিক আছে' : 'ব্যর্থ'}. রিপোর্ট করা সেন্সর: ${8 - offline.length}/8${offline.length ? ` — অফলাইন: ${offline.join(', ')}` : ''}। সেন্সর অফলাইনে থাকলে রিডিং স্থির থাকে এবং পুনঃসংযোগ পর্যন্ত বিশ্বাসযোগ্য নয়।`,
      lang,
    );
  }

  // ── report / results ──
  if (has(q, 'report') || has(q, 'result')) {
    return state.lastTestAt
      ? t(`Your latest SIMULATED water test was at ${new Date(state.lastTestAt).toLocaleString()}. Overall indicator: ${getOverallStatus(state)}. Open the Water Quality Report for the full breakdown, and ask me about any parameter that concerns you.`,
          `আপনার সর্বশেষ সিমুলেটেড পানি পরীক্ষা: ${new Date(state.lastTestAt).toLocaleString()}। সামগ্রিক সূচক: ${getOverallStatus(state)}। পূর্ণ বিশ্লেষণের জন্য Water Quality Report খুলুন এবং যেকোনো প্যারামিটার নিয়ে জিজ্ঞেস করুন।`, lang)
      : t('No water test has been run yet in this simulation. Go to "Test Water" to run a simulated test first.', 'এখনো এই সিমুলেশনে কোনো পানি পরীক্ষা হয়নি। প্রথমে সিমুলেটেড পরীক্ষা চালাতে "Test Water"-এ যান।', lang);
  }

  // ── tank / level / maintenance ──
  if (has(q, 'level')) {
    const lvl = state.tank.levelPercent;
    return t(`Current SIMULATED tank level: ${lvl}% of ${state.tank.capacityLiters} L. ${lvl < 25 ? 'Level is low — refill soon to avoid pump dry-run and stagnation.' : lvl > 95 ? 'Tank is nearly full — check overflow and inflow.' : 'Level is within a healthy range.'}`,
      `বর্তমান সিমুলেটেড ট্যাংক স্তর: ${state.tank.capacityLiters} L-এর ${lvl}%। ${lvl < 25 ? 'স্তর কম — পাম্প ড্রাই-রান ও স্থবিরতা এড়াতে শীঘ্রই ভরুন।' : lvl > 95 ? 'ট্যাংক প্রায় ভরা — ওভারফ্লো ও ইনফ্লো দেখুন।' : 'স্তর স্বাস্থ্যকর সীমায় আছে।'}`, lang);
  }
  if (has(q, 'maintenance') || has(q, 'tank')) {
    return t(
      `Tank maintenance tips: (1) Clean and disinfect the tank every 3–6 months — empty, scrub, rinse, and use a food-grade disinfectant diluted per instructions. (2) Ensure the tank lid seals tightly to keep out dust, insects and animals. (3) Check for sediment at the bottom; sediment harbors microbes. (4) Inspect inlet/outlet valves and overflow pipe. (5) If water tests positive for microbes or arsenic, clean before refilling.`,
      `ট্যাংক রক্ষণাবেক্ষণ: (১) প্রতি ৩–৬ মাসে ট্যাংক পরিষ্কার ও জীবাণুমুক্ত করুন — খালি করে ঘষে ধুয়ে নির্দেশ মতো ফুড-গ্রেড জীবাণুনাশক ব্যবহার করুন। (২) ঢাকনা শক্ত করে রাখুন যাতে ধুলো, পোকা ও حیوان ঢুকতে না পারে। (৩) তলদেশের পলি দেখুন — পলিতে অণুজীব থাকে। (৪) ইনলেট/আউটলেট ভালভ ও ওভারফ্লো পাইপ পরীক্ষা করুন। (৫) অণুজীব বা আর্সেনিক পজিটিভ হলে রিফিলের আগে পরিষ্কার করুন।`,
      lang,
    );
  }
  if (has(q, 'lab')) {
    return t(
      `Laboratory testing is necessary when: a specialized test is positive or inconclusive; routine sensors show persistent abnormal readings; you notice odor, color or taste changes; or before confirming water is safe for drinking, especially for infants, elderly, or immunocompromised family members. In Bangladesh, test for arsenic, coliform/E. coli, turbidity, pH, iron and heavy metals through an accredited lab or government water testing center.`,
      `ল্যাবরেটরি পরীক্ষা প্রয়োজন যখন: বিশেষায়িত পরীক্ষা পজিটিভ বা অনিশ্চিত; রুটিন সেন্সরে লাগাতার অস্বাভাবিক রিডিং; গন্ধ, রং বা স্বাদে sanjhay পেয়েছেন পরিবর্তন; অথবা পানীয় নিরাপত্তা নিশ্চিত করার আগে — বিশেষ করে শিশু, বয়স্ক বা রোগপ্রতিরোধ ক্ষমতাহীন সদস্যদের জন্য। বাংলাদেশে স্বীকৃত ল্যাব বা সরকারি পানি পরীক্ষাগারে আর্সেনিক, কলিফর্ম/E. coli, টার্বিডিটি, pH, লোহা ও ভারী ধাতু পরীক্ষা করান।`,
      lang,
    );
  }

  // ── fallback: summarize current state ──
  const abnormal = Object.values(state.readings).filter((r) => r.status !== 'normal' && r.connected);
  return t(
    `I can help with your SIMULATED tank water! Current overall indicator: "${overall}". ${abnormal.length ? `Abnormal: ${abnormal.map((r) => `${PARAM_MAP[r.paramId].name} ${r.value} ${PARAM_MAP[r.paramId].unit}`).join(', ')}.` : 'All connected sensors are within reference ranges.'} Drinking-water safety: ${d.status === 'unconfirmed' ? 'UNCONFIRMED — arsenic and microbial tests have not been completed.' : d.status}.\n\nTry asking: "Is my water safe to drink?", "Why is my TDS high?", "What does turbidity mean?", "How do I detect arsenic?", "What should I do about a leak?" — in English or বাংলা.`,
    `আমি আপনার সিমুলেটেড ট্যাংক পানি নিয়ে সাহায্য করতে পারি! বর্তমান সামগ্রिक সূচক: "${overall}"। ${abnormal.length ? `অস্বাভাবিক: ${abnormal.map((r) => `${PARAM_MAP[r.paramId].nameBn} ${r.value} ${PARAM_MAP[r.paramId].unit}`).join(', ')}।` : 'সব সংযুক্ত সেন্সর রেফারেন্স সীমায় আছে।'} পানীয় নিরাপত্তা: ${d.status === 'unconfirmed' ? 'অনিশ্চিত — আর্সেনিক ও অণুজীব পরীক্ষা সম্পন্ন হয়নি।' : d.status}।\n\nজিজ্ঞেস করুন: "আমার পানি কি পানীয় নিরাপদ?", "আমার TDS কেন বেশি?", "টার্বিডিটি মানে কী?", "আর্সেনিক কীভাবে শনাক্ত করব?", "লিক হলে কী করব?" — ইংরেজি বা বাংলা।`,
    lang,
  );
}

// Short AI summary for results/report pages
export function generateWaterSummary(state: SimState, lang: Lang = 'en'): string {
  const d = getDrinkingSafety(state);
  const abnormal = Object.values(state.readings).filter((r) => r.status !== 'normal' && r.connected);
  const offline = Object.values(state.readings).filter((r) => !r.connected);
  const lines: string[] = [];
  lines.push(
    t(`AquaSense AI analysis of your SIMULATED test:`, `আপনার সিমুলেটেড পরীক্ষার AquaSense AI বিশ্লেষণ:`, lang),
  );
  if (offline.length) {
    lines.push(t(`• ${offline.length} sensor(s) offline — readings incomplete: ${offline.map((r) => PARAM_MAP[r.paramId].name).join(', ')}.`, `• ${offline.length}টি সেন্সর অফলাইন — অসম্পূর্ণ রিডিং: ${offline.map((r) => PARAM_MAP[r.paramId].nameBn).join(', ')}।`, lang));
  }
  if (abnormal.length === 0) {
    lines.push(t(`• All routine sensor readings are within reference ranges — a good screening sign.`, `• সব রুটিন সেন্সর রিডিং রেফারেন্স সীমায় — ভালো স্ক্রিনিং লক্ষণ।`, lang));
  } else {
    for (const r of abnormal) {
      const p = PARAM_MAP[r.paramId];
      lines.push(
        t(`• ${p.name} is ${r.value} ${p.unit} (${r.status}) — ${r.status === 'risk' ? 'significantly abnormal; investigate before use.' : 'outside preferred range; monitor.'}`,
          `• ${p.nameBn} ${r.value} ${p.unit} (${r.status}) — ${r.status === 'risk' ? 'উল্লেখযোগ্যভাবে অস্বাভাবিক; ব্যবহারের আগে তদন্ত করুন।' : 'পছন্দের সীমার বাইরে; পর্যবেক্ষণ করুন।'}`, lang),
      );
    }
  }
  const posTests = (['arsenic', 'microbial'] as const).filter((id) => state.tests[id].status === 'positive');
  if (posTests.length) {
    lines.push(t(`• SPECIALIZED TEST ALERT: ${posTests.map((id) => state.tests[id].name).join(' and ')} returned POSITIVE (simulated). Do not drink this water; send a sample to an accredited laboratory.`, `• বিশেষায়িত পরীক্ষায় সতর্কতা: ${posTests.map((id) => state.tests[id].nameBn).join(' ও ')} পজিটিভ (সিমুলেটেড) এসেছে। এই পানি পান করবেন না; নমুনা স্বীকৃত ল্যাবে পাঠান।`, lang));
  } else {
    lines.push(t(`• Arsenic and microbial tests: not yet confirmed negative — these cannot be measured by routine sensors.`, `• আর্সেনিক ও অণুজীব পরীক্ষা: এখনো নেগেটিভ নিশ্চিত হয়নি — এগুলো রুটিন সেন্সর দিয়ে মাপা যায় না।`, lang));
  }
  lines.push('', d.note);
  return lines.join('\n');
}
