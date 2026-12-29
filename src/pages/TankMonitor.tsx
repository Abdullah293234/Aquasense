import { ArrowDownToLine, ArrowUpFromLine, AlertTriangle, Cpu, Wifi, Cloud, Activity } from 'lucide-react';
import { useSim } from '../sim/engine';
import { Card, SimBadge, StatusPill, TankIllustration } from '../components/ui';
import { PARAM_MAP } from '../sim/params';

export default function TankMonitor() {
  const { state, historyFor } = useSim();
  const { tank, devices, readings } = state;
  const linkUp = devices.esp32 && devices.wifi;

  // estimated water lost vs highest level in last 24h
  const lossLiters = (() => {
    const pts = historyFor(24 * 60 * 60 * 1000);
    const lvls = pts.map((p) => p.values.level).filter((v): v is number => typeof v === 'number');
    if (!lvls.length) return 0;
    const max = Math.max(...lvls);
    return Math.max(0, Math.round((tank.capacityLiters * (max - tank.levelPercent)) / 100));
  })();

  return (
    <div className="space-y-5 animate-rise">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Tank Monitoring</h1>
          <p className="text-sm text-slate-500 mt-0.5">Live simulated view of your household water tank.</p>
        </div>
        <SimBadge />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        {/* tank visual */}
        <Card className="lg:col-span-3 p-5">
          <TankIllustration levelPercent={tank.levelPercent} leakage={tank.leakage} />
          <div className="grid grid-cols-3 gap-3 mt-4 text-center">
            <div className="rounded-xl bg-sky-50 border border-sky-100 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Capacity</p>
              <p className="text-lg font-extrabold text-navy-900">{tank.capacityLiters} L</p>
            </div>
            <div className="rounded-xl bg-aqua-50 border border-aqua-100 p-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Current</p>
              <p className="text-lg font-extrabold text-aqua-700">{tank.levelPercent}%</p>
            </div>
            <div className={`rounded-xl border p-3 ${tank.leakage ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Leakage</p>
              <p className={`text-lg font-extrabold ${tank.leakage ? 'text-red-600' : 'text-emerald-600'}`}>{tank.leakage ? 'DETECTED' : 'Clear'}</p>
            </div>
          </div>
          {/* inflow/outflow */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${tank.inflow ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-400'}`}>
              <ArrowDownToLine className="h-4 w-4" /> Inflow {tank.inflow ? 'ON' : 'OFF'}
            </div>
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${tank.outflow ? 'bg-amber-50 text-amber-700' : 'bg-slate-50 text-slate-400'}`}>
              <ArrowUpFromLine className="h-4 w-4" /> Outflow {tank.outflow ? 'ON' : 'OFF'}
            </div>
          </div>
        </Card>

        {/* device status */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-4">
            <h2 className="font-bold text-navy-900 text-sm mb-3">System Devices</h2>
            <div className="space-y-2">
              {[
                { icon: Cpu, label: 'ESP32 Controller', ok: devices.esp32, sub: devices.esp32 ? 'Sampling & processing' : 'Powered off' },
                { icon: Wifi, label: 'Wi-Fi Link', ok: devices.wifi, sub: devices.wifi ? 'Connected to router' : 'Disconnected' },
                { icon: Cloud, label: 'Cloud Sync', ok: devices.cloud && linkUp, sub: devices.cloud && linkUp ? 'Dashboard receiving data' : 'Sync interrupted' },
              ].map((d) => (
                <div key={d.label} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${d.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <d.icon className="h-4 w-4 text-slate-400" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-navy-900">{d.label}</p>
                    <p className="text-[11px] text-slate-400">{d.sub}</p>
                  </div>
                  <span className={`text-[10px] font-bold ${d.ok ? 'text-emerald-600' : 'text-red-500'}`}>{d.ok ? 'OK' : 'DOWN'}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-slate-400">
              Last simulated transmission: {devices.lastTransmission ? new Date(devices.lastTransmission).toLocaleTimeString() : '—'} · {devices.transmissionCount} packets
            </p>
          </Card>

          <Card className="p-4">
            <h2 className="font-bold text-navy-900 text-sm mb-3">Installed Sensors</h2>
            <div className="space-y-1.5">
              {Object.values(readings).map((r) => (
                <div key={r.paramId} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 font-medium">{PARAM_MAP[r.paramId].name}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-bold text-navy-900">{r.value} {PARAM_MAP[r.paramId].unit}</span>
                    <StatusPill status={r.connected ? r.status : 'offline'} />
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {tank.leakage && (
        <Card className="p-4 border-red-200 bg-red-50/60">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-red-800 text-sm">Leakage Detected (Simulated)</p>
              <p className="text-xs text-red-600">Water may be escaping. Check valves, joints and the tank base.</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xl font-extrabold text-red-600">{lossLiters} L</p>
              <p className="text-[10px] font-semibold text-red-500 uppercase">est. lost / 24h</p>
            </div>
          </div>
        </Card>
      )}
      <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><Activity className="h-3 w-3" /> Tank level updates automatically during simulation.</p>
    </div>
  );
}
