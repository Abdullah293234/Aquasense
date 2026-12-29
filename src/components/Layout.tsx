import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home, FlaskConical, FileText, Droplets, Bot, History, Bell,
  Wrench, Settings, LogOut, ShieldCheck, X, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../app/auth';
import { useSim } from '../sim/engine';
import { Logo, SimBadge } from './ui';

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/test', label: 'Test Water', icon: FlaskConical },
  { to: '/report', label: 'Water Report', icon: FileText },
  { to: '/tank', label: 'Tank Monitor', icon: Droplets },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/history', label: 'History', icon: History },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/test', label: 'Test', icon: FlaskConical },
  { to: '/assistant', label: 'AI', icon: Bot },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'More', icon: Settings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { activeAlerts } = useSim();
  const nav = useNavigate();

  // ── alert toast ──
  const [toast, setToast] = useState<(typeof activeAlerts)[number] | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    // mark existing alerts as seen on mount so we only toast NEW ones
    if (seenRef.current.size === 0) {
      activeAlerts.forEach((a) => seenRef.current.add(a.id));
      return;
    }
    const fresh = activeAlerts.find((a) => !seenRef.current.has(a.id));
    if (fresh) {
      seenRef.current.add(fresh.id);
      setToast(fresh);
      const t = setTimeout(() => setToast(null), 6000);
      return () => clearTimeout(t);
    }
  }, [activeAlerts]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-50 via-sky-50/60 to-white flex">
      {/* ── Desktop sidebar ── */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200/70 bg-white/80 backdrop-blur sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
          <Logo />
          <div>
            <p className="font-extrabold text-navy-900 leading-tight text-base">AquaSense</p>
            <p className="text-[10px] text-slate-400 font-medium leading-tight">Smart Water Quality Monitoring System</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-aqua-50 text-navy-800' : 'text-slate-500 hover:bg-slate-50 hover:text-navy-700'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-4.5 w-4.5 h-[18px] w-[18px] ${isActive ? 'text-aqua-600' : ''}`} />
                  {label}
                  {to === '/alerts' && activeAlerts.length > 0 && (
                    <span className="ml-auto rounded-full bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5">{activeAlerts.length}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-slate-100">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-aqua-400 to-navy-600 text-white flex items-center justify-center text-sm font-bold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-navy-900 truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.household}</p>
            </div>
            <button
              onClick={() => { logout(); nav('/login'); }}
              className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main column ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* top bar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200/70">
          <div className="flex items-center justify-between px-4 sm:px-6 h-14">
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <Logo size="sm" />
              <div className="min-w-0">
                <p className="font-extrabold text-navy-900 leading-tight truncate">AquaSense</p>
                <p className="text-[9px] text-slate-400 font-medium leading-tight truncate">Smart Water Quality Monitoring System</p>
              </div>
            </div>
            <div className="hidden lg:block text-sm font-semibold text-navy-800">
              AquaSense – Smart Water Quality Monitoring System
            </div>
            <div className="flex items-center gap-2">
              <SimBadge />
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span className="hidden sm:inline text-[11px] font-semibold text-emerald-600">Demo Mode</span>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 pb-24 lg:pb-8 max-w-5xl w-full mx-auto">
          <Outlet />
        </main>

        {/* ── Alert toast ── */}
        {toast && (
          <button
            onClick={() => { nav('/alerts'); setToast(null); }}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-red-200 bg-white shadow-2xl p-3.5 flex items-start gap-3 animate-rise text-left"
          >
            <span className="h-9 w-9 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4.5 w-4.5 h-[18px] w-[18px] text-red-500" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-bold text-navy-900">{toast.title}</span>
              <span className="block text-xs text-slate-500 truncate">{toast.message}</span>
            </span>
            <X className="h-4 w-4 text-slate-300 shrink-0" onClick={(e) => { e.stopPropagation(); setToast(null); }} />
          </button>
        )}

        {/* ── Mobile bottom nav ── */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 backdrop-blur border-t border-slate-200">
          <div className="grid grid-cols-5">
            {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center py-2 text-[10px] font-semibold ${isActive ? 'text-aqua-600' : 'text-slate-400'}`
                }
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {to === '/alerts' && activeAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-2 h-2 w-2 rounded-full bg-red-500" />
                  )}
                </span>
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
