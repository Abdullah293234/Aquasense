import { useState } from 'react';
import {
  ShieldCheck, Home as HomeIcon, Droplets, AlertTriangle,
  FlaskConical, Beaker, Wrench, ArrowDownToLine, Bug, CheckCircle2,
} from 'lucide-react';
import { useSim } from '../sim/engine';
import { SCENARIOS } from '../sim/scenarios';
import { Card, SimBadge, StatusPill } from '../components/ui';

const SECTIONS = [
  {
    icon: ShieldCheck, title: 'Drinking Water Considerations',
    body: 'Routine sensors (pH, TDS, EC, turbidity, temperature, dissolved oxygen) are a SCREENING tool only. They cannot detect arsenic, heavy metals, or microbes. A "Normal Indicator" never means certified safe — always confirm with laboratory testing before drinking, especially for infants, elderly, or immunocompromised family members.',
  },
  {
    icon: HomeIcon, title: 'Different Uses, Different Risks',
    body: 'Drinking and cooking demand the highest water quality — contaminants concentrate when water boils. Bathing has a lower bar but contaminated water can irritate skin or infect wounds. Washing clothes or flushing toilets is less sensitive. Never cook with water you would not drink.',
  },
  {
    icon: Wrench, title: 'Tank Maintenance Schedule',
    body: 'Every 3–6 months: empty the tank, scrub interior surfaces, rinse thoroughly, and disinfect with a food-grade disinfectant (e.g. diluted chlorine) following manufacturer instructions. Check the lid seal, inlet/outlet valves, overflow pipe, and remove sediment from the bottom — sediment harbors bacteria.',
  },
  {
    icon: FlaskConical, title: 'Arsenic Awareness (Bangladesh)',
    body: 'Arsenic occurs naturally in groundwater across Bangladesh and is a leading cause of poisoning. It is colorless, tasteless, and INVISIBLE to pH/TDS/EC/turbidity sensors. Only specialized chemical tests or laboratory analysis can detect it. BOILING DOES NOT REMOVE ARSENIC. Test tube kits and lab analysis are available through government and private labs.',
  },
  {
    icon: Bug, title: 'Microbial Contamination',
    body: 'Bacteria, viruses and parasites enter through damaged tank covers, contaminated supply, or poor hygiene. They cannot be seen or measured by electronic sensors. Symptoms of contaminated water include stomach illness. Proper boiling (rolling boil ≥1 minute, 3 minutes at altitude) reduces many microbes — but cannot remove chemicals like arsenic.',
  },
  {
    icon: Droplets, title: 'Water Leakage',
    body: 'Even small leaks waste water, lower tank level (causing pump dry-run), and can draw contaminants into stored water. Check pipe joints, outlet valves, overflow pipes, and the tank base regularly. If your AquaSense leakage alert triggers, inspect immediately and turn off the supply if needed.',
  },
  {
    icon: Beaker, title: 'When Laboratory Testing Is Necessary',
    body: 'Send a sample to an accredited laboratory when: a specialized test is positive or inconclusive; sensors show persistent abnormal readings; you notice odor, color, or taste changes; after tank cleaning or plumbing work; and periodically (e.g. annually) as routine screening. In Bangladesh test for arsenic, coliform/E. coli, turbidity, pH, iron and heavy metals.',
  },
];

export default function Maintenance() {
  const { state, overall, runScenario, reset } = useSim();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="space-y-5 animate-rise max-w-3xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Tank Maintenance & Safety Guide</h1>
          <p className="text-sm text-slate-500 mt-0.5">Care for your tank and understand your water.</p>
        </div>
        <SimBadge />
      </div>

      {/* quick care checklist */}
      <Card className="p-5 bg-gradient-to-br from-aqua-50 to-white border-aqua-200">
        <h2 className="font-bold text-navy-900 mb-3 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-aqua-600" /> Monthly Care Checklist</h2>
        <ul className="space-y-2 text-sm text-slate-600">
          {[
            'Check tank lid seal is tight and intact',
            'Inspect inlet/outlet valves and overflow pipe',
            'Look for sediment at the tank bottom',
            'Verify water level is between 25–95%',
            'Review AquaSense alerts and run a water test',
          ].map((c) => (
            <li key={c} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-aqua-500 shrink-0" /> {c}
            </li>
          ))}
        </ul>
      </Card>

      {/* guide sections */}
      <div className="space-y-3">
        {SECTIONS.map((s, i) => (
          <Card key={s.title} className="overflow-hidden">
            <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center gap-3 p-4 text-left">
              <span className="h-9 w-9 rounded-xl bg-aqua-50 border border-aqua-100 flex items-center justify-center shrink-0">
                <s.icon className="h-4.5 w-4.5 h-[18px] w-[18px] text-aqua-600" />
              </span>
              <span className="flex-1 font-bold text-navy-900 text-sm">{s.title}</span>
              <span className={`text-slate-300 transition ${open === i ? 'rotate-90' : ''}`}>▸</span>
            </button>
            {open === i && <p className="px-4 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-50 pt-3">{s.body}</p>}
          </Card>
        ))}
      </div>

      {/* demo controls (for presenters) */}
      <Card className="p-5 border-dashed border-2 border-slate-200">
        <h2 className="font-bold text-navy-900 mb-1 flex items-center gap-2"><ArrowDownToLine className="h-4 w-4 text-slate-400" /> Demo Controls</h2>
        <p className="text-xs text-slate-400 mb-3">Presenter tools — simulate different water conditions instantly. Current status: <StatusPill status={overall} /></p>
        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              onClick={() => runScenario(s.id)}
              title={s.description}
              className={`text-xs font-bold rounded-xl px-3 py-2 border transition ${state.scenarioName === s.name ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-600 border-slate-200 hover:border-aqua-300'}`}
            >
              {s.name}
            </button>
          ))}
          <button onClick={reset} className="text-xs font-bold rounded-xl px-3 py-2 bg-red-50 text-red-600 border border-red-200 hover:bg-red-100">
            Reset Simulation
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> These controls only change SIMULATED data — no real hardware or water is involved.</p>
      </Card>
    </div>
  );
}
