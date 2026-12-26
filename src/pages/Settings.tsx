import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Home as HomeIcon, Droplets, LogOut, Save, Info, FlaskConical } from 'lucide-react';
import { useAuth } from '../app/auth';
import { useSim } from '../sim/engine';
import { Card, SimBadge } from '../components/ui';

export default function Settings() {
  const { user, updateProfile, logout } = useAuth();
  const { state, reset } = useSim();
  const nav = useNavigate();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    household: user?.household ?? '',
    tankCapacity: String(user?.tankCapacity ?? 1000),
  });
  const [saved, setSaved] = useState(false);

  const save = () => {
    updateProfile({ name: form.name, household: form.household, tankCapacity: +form.tankCapacity || 1000 });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-5 animate-rise max-w-2xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">Profile, household and app preferences.</p>
        </div>
        <SimBadge />
      </div>

      {/* profile */}
      <Card className="p-5">
        <h2 className="font-bold text-navy-900 mb-4 flex items-center gap-2"><User className="h-4 w-4 text-aqua-600" /> Profile</h2>
        <div className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-500">Full name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-aqua-400" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-500">Email</span>
            <input value={user?.email ?? ''} disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-400" />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><HomeIcon className="h-3 w-3" /> Household name</span>
              <input value={form.household} onChange={(e) => setForm({ ...form, household: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-aqua-400" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><Droplets className="h-3 w-3" /> Tank capacity (L)</span>
              <input type="number" value={form.tankCapacity} onChange={(e) => setForm({ ...form, tankCapacity: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-aqua-400" />
            </label>
          </div>
          <button onClick={save} className="flex items-center gap-2 rounded-xl bg-navy-800 text-white font-bold text-sm px-4 py-2.5 hover:bg-navy-700">
            <Save className="h-4 w-4" /> {saved ? 'Saved!' : 'Save Profile'}
          </button>
        </div>
      </Card>

      {/* about simulation */}
      <Card className="p-5">
        <h2 className="font-bold text-navy-900 mb-2 flex items-center gap-2"><Info className="h-4 w-4 text-aqua-600" /> About This Demo</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          AquaSense is a <span className="font-semibold">software-only simulation</span> of a smart household water quality monitoring system.
          All sensor readings, device states, test results and alerts are generated locally in your browser —
          no physical ESP32, sensors, water samples or laboratory equipment are connected.
        </p>
        <div className="mt-3 grid sm:grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-extrabold text-navy-900">{state.reports.length}</p><p className="text-[10px] text-slate-400 font-semibold uppercase">Tests run</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-extrabold text-navy-900">{state.alerts.length}</p><p className="text-[10px] text-slate-400 font-semibold uppercase">Total alerts</p></div>
          <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-extrabold text-navy-900">{state.history.length}</p><p className="text-[10px] text-slate-400 font-semibold uppercase">Data points</p></div>
        </div>
        <button onClick={() => { if (confirm('Reset all simulated data to defaults?')) { reset(); } }} className="mt-4 text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 hover:bg-red-100">
          Reset Simulation Data
        </button>
      </Card>

      {/* specialized testing note */}
      <Card className="p-5 border-violet-200 bg-violet-50/40">
        <h2 className="font-bold text-navy-900 mb-2 flex items-center gap-2"><FlaskConical className="h-4 w-4 text-violet-500" /> Specialized Testing</h2>
        <p className="text-sm text-slate-600">
          Arsenic and microbial contamination require dedicated laboratory tests. This simulator lets you preview
          possible outcomes, but real-world decisions should always rely on accredited laboratory results.
        </p>
      </Card>

      {/* logout */}
      <button onClick={() => { logout(); nav('/login'); }} className="w-full flex items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 text-red-600 font-bold py-3.5 hover:bg-red-100 transition">
        <LogOut className="h-4 w-4" /> Logout
      </button>
    </div>
  );
}
