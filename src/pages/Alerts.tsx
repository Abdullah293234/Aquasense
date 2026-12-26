import { useState } from 'react';
import { Bell, CheckCheck, AlertTriangle, Info, AlertOctagon, Trash2 } from 'lucide-react';
import { useSim } from '../sim/engine';
import { Card, SimBadge } from '../components/ui';
import type { AlertSeverity } from '../types';

const SEV_META: Record<AlertSeverity, { icon: any; cls: string; label: string }> = {
  info: { icon: Info, cls: 'text-sky-600 bg-sky-50 border-sky-200', label: 'Info' },
  warning: { icon: AlertTriangle, cls: 'text-amber-600 bg-amber-50 border-amber-200', label: 'Warning' },
  critical: { icon: AlertOctagon, cls: 'text-red-600 bg-red-50 border-red-200', label: 'Critical' },
};

export default function Alerts() {
  const { state, activeAlerts, acknowledgeAlert, acknowledgeAll, clearAcknowledged } = useSim();
  const [filter, setFilter] = useState<'all' | AlertSeverity>('all');
  const [showAck, setShowAck] = useState(false);

  const acknowledged = state.alerts.filter((a) => a.acknowledged).slice().reverse();
  const list = showAck ? acknowledged : activeAlerts.filter((a) => filter === 'all' || a.severity === filter);

  return (
    <div className="space-y-5 animate-rise max-w-3xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Notifications & Alerts</h1>
          <p className="text-sm text-slate-500 mt-0.5">Generated automatically by simulation events.</p>
        </div>
        <SimBadge />
      </div>

      {/* controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-slate-200 overflow-hidden">
          {(['all', 'critical', 'warning', 'info'] as const).map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setShowAck(false); }}
              className={`px-3 py-1.5 text-xs font-bold capitalize transition ${!showAck && filter === f ? 'bg-navy-800 text-white' : 'bg-white text-slate-500'}`}
            >
              {f}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAck(!showAck)} className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition ${showAck ? 'bg-navy-800 text-white border-navy-800' : 'bg-white text-slate-500 border-slate-200'}`}>
          Acknowledged ({acknowledged.length})
        </button>
        <div className="ml-auto flex gap-2">
          {!showAck && activeAlerts.length > 0 && (
            <button onClick={acknowledgeAll} className="flex items-center gap-1 text-xs font-bold text-aqua-700 bg-aqua-50 border border-aqua-200 rounded-xl px-3 py-1.5">
              <CheckCheck className="h-3.5 w-3.5" /> Ack all
            </button>
          )}
          {showAck && acknowledged.length > 0 && (
            <button onClick={clearAcknowledged} className="flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* list */}
      <div className="space-y-3">
        {list.length === 0 && (
          <Card className="p-8 text-center">
            <Bell className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-500">{showAck ? 'No acknowledged alerts' : 'No active alerts — all clear!'}</p>
          </Card>
        )}
        {list.map((a) => {
          const m = SEV_META[a.severity];
          return (
            <Card key={a.id} className={`p-4 border ${a.severity === 'critical' ? 'border-red-200' : a.severity === 'warning' ? 'border-amber-200' : 'border-slate-200'}`}>
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${m.cls}`}>
                  <m.icon className="h-4 w-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-navy-900 text-sm">{a.title}</p>
                    <span className={`text-[9px] font-bold uppercase tracking-wide rounded px-1.5 py-0.5 border ${m.cls}`}>{m.label}</span>
                    {a.acknowledged && <span className="text-[9px] font-bold text-slate-400">ACKNOWLEDGED</span>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{a.message}</p>
                  <p className="text-xs text-slate-500 mt-1"><span className="font-semibold text-navy-800">Next step:</span> {a.recommendation}</p>
                  <p className="text-[10px] text-slate-400 mt-1.5">{new Date(a.timestamp).toLocaleString()}</p>
                </div>
                {!a.acknowledged && !showAck && (
                  <button onClick={() => acknowledgeAlert(a.id)} className="text-[11px] font-bold text-aqua-700 bg-aqua-50 border border-aqua-200 rounded-lg px-2.5 py-1.5 shrink-0 hover:bg-aqua-100">
                    Acknowledge
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
