import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Home as HomeIcon, Droplets, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../app/auth';
import { Logo } from '../components/ui';

function Field({ icon: Icon, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: any }) {
  return (
    <div className="relative">
      <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      <input
        {...props}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-4 py-3 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-aqua-400 focus:border-aqua-400 transition"
      />
    </div>
  );
}

export function Login() {
  const { login, demoLogin } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = login(email, password);
    if (r.ok) nav('/');
    else setError(r.error || 'Login failed');
  };

  return (
    <Shell>
      <h1 className="text-2xl font-extrabold text-navy-900">Welcome back</h1>
      <p className="text-sm text-slate-500 mt-1">Sign in to monitor your household water.</p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <Field icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <div className="relative">
          <Field icon={Lock} type={show ? 'text' : 'password'} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {error && <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-slate-500 cursor-pointer">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded accent-aqua-600" />
            Remember me
          </label>
          <button type="button" className="text-aqua-600 font-semibold hover:underline" onClick={() => setError('Password reset is disabled in this demo. Use the demo account or register again.')}>
            Forgot password?
          </button>
        </div>
        <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-aqua-500 to-navy-700 text-white font-bold py-3 flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-aqua-500/25">
          Login <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <button onClick={() => { demoLogin(); nav('/'); }} className="mt-3 w-full rounded-xl border border-aqua-200 bg-aqua-50/60 text-navy-800 font-semibold py-2.5 text-sm hover:bg-aqua-50 transition">
        Try Demo Account
      </button>
      <p className="mt-4 text-center text-sm text-slate-500">
        New to AquaSense?{' '}
        <Link to="/register" className="text-aqua-600 font-bold hover:underline">Create Account</Link>
      </p>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', household: '', tankCapacity: '1000' });
  const [error, setError] = useState('');
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 4) return setError('Password must be at least 4 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    const r = register({ name: form.name, email: form.email, household: form.household || 'My Household', tankCapacity: +form.tankCapacity || 1000, password: form.password });
    if (r.ok) nav('/');
    else setError(r.error || 'Registration failed');
  };

  return (
    <Shell>
      <h1 className="text-2xl font-extrabold text-navy-900">Create your account</h1>
      <p className="text-sm text-slate-500 mt-1">Set up your smart water home in a minute.</p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <Field icon={User} placeholder="Full name" value={form.name} onChange={set('name')} required />
        <Field icon={Mail} type="email" placeholder="Email address" value={form.email} onChange={set('email')} required />
        <Field icon={HomeIcon} placeholder="Household name (e.g. Rahman Family)" value={form.household} onChange={set('household')} />
        <div className="grid grid-cols-2 gap-3">
          <Field icon={Droplets} type="number" placeholder="Tank capacity (L)" value={form.tankCapacity} onChange={set('tankCapacity')} />
          <div className="relative">
            <Field icon={Lock} type="password" placeholder="Password" value={form.password} onChange={set('password')} required />
          </div>
        </div>
        <Field icon={Lock} type="password" placeholder="Confirm password" value={form.confirm} onChange={set('confirm')} required />
        {error && <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-aqua-500 to-navy-700 text-white font-bold py-3 flex items-center justify-center gap-2 hover:opacity-90 transition shadow-lg shadow-aqua-500/25">
          Create Account <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account? <Link to="/login" className="text-aqua-600 font-bold hover:underline">Login</Link>
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-aqua-900 flex items-center justify-center p-4">
      {/* decorative bubbles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="absolute rounded-full bg-white/5" style={{
            width: 40 + i * 22, height: 40 + i * 22,
            left: `${8 + i * 12}%`, top: `${15 + (i % 4) * 18}%`,
            animation: `rise ${6 + i}s ease-in-out infinite alternate`,
          }} />
        ))}
      </div>
      <div className="relative w-full max-w-md">
        <div className="flex items-center gap-3 justify-center mb-6">
          <Logo size="lg" />
          <div className="text-left">
            <p className="text-2xl font-extrabold text-white tracking-tight">AquaSense</p>
            <p className="text-xs text-aqua-300 font-medium">Smart Water. Safer Homes.</p>
          </div>
        </div>
        <div className="rounded-3xl bg-white/95 backdrop-blur shadow-2xl p-6 sm:p-8">
          {children}
        </div>
        <p className="mt-4 text-center text-[11px] text-aqua-200/80">
          Simulator preview — no real water is tested. All readings are simulated.
        </p>
      </div>
    </div>
  );
}
