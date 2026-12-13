import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CalendarCheck2,
  ShieldCheck,
  Wrench,
  Boxes,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@labloop.edu', password: 'password123' },
  { label: 'Lab Staff', email: 'staff@labloop.edu', password: 'password123' },
  { label: 'Student', email: 'student@labloop.edu', password: 'password123' },
  { label: 'Faculty', email: 'faculty@labloop.edu', password: 'password123' },
];

export function LandingAuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showAuthCard, setShowAuthCard] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@labloop.edu');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role, department });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar matching Image 4 */}
      <header className="bg-[#3a2d4c] text-white border-b border-purple-900/20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-400 to-violet-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight">LabLoop</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-purple-200/80">
              Campus Equipment &amp; Maintenance SaaS
            </span>
            <button
              onClick={() => setShowAuthCard(true)}
              className="lab-btn-primary px-4 py-2 text-xs cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Split Hero Section */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-12 items-center">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-purple-600">
            Shared Resource &amp; Maintenance System
          </p>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#332747] leading-[1.12]">
            Lab management isn&apos;t about spreadsheets. It&apos;s{' '}
            <span className="bg-gradient-to-r from-purple-500 to-fuchsia-400 bg-clip-text text-transparent">
              about clarity.
            </span>
          </h1>

          <p className="text-base text-[#665b7d] max-w-lg leading-relaxed">
            Centralize shared laptops, projectors, dev boards, and lab
            instruments. Prevent booking conflicts automatically, track check-outs,
            and resolve maintenance issues without WhatsApp chaos.
          </p>

          {!showAuthCard ? (
            <div className="space-y-5 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setShowAuthCard(true)}
                  className="lab-btn-primary px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => quickLogin('admin@labloop.edu', 'password123')}
                  disabled={submitting}
                  className="lab-btn-secondary px-5 py-3 text-sm cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'Instant Admin Demo'}
                </button>
              </div>

              <div className="pt-2">
                <p className="text-xs font-medium text-[#7f7597] mb-2">
                  Quick demo sign-in by role:
                </p>
                <div className="flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.label}
                      onClick={() => quickLogin(acc.email, acc.password)}
                      disabled={submitting}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-purple-200/80 text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="lab-card p-6 max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-[#231b36]">
                  {mode === 'login' ? 'Sign in to LabLoop' : 'Create LabLoop Account'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setError('');
                  }}
                  className="text-xs font-semibold text-purple-600 hover:text-purple-800 cursor-pointer"
                >
                  {mode === 'login' ? 'Create account' : 'Have an account? Sign in'}
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ananya Sharma"
                        className="lab-input"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                          Role
                        </label>
                        <select
                          value={role}
                          onChange={(e) =>
                            setRole(e.target.value as 'student' | 'faculty')
                          }
                          className="lab-input"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                          Department
                        </label>
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="lab-input"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@labloop.edu"
                    className="lab-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="lab-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="lab-btn-primary w-full py-2.5 text-sm cursor-pointer"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              <div className="mt-4 pt-3 border-t border-purple-100">
                <p className="text-[11px] text-[#7f7597] mb-2">
                  Or try a pre-seeded demo account:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.label}
                      type="button"
                      onClick={() => quickLogin(acc.email, acc.password)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 cursor-pointer"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Hero Column — Stacked Preview Cards matching Image 4 */}
        <div className="lg:col-span-6 space-y-5">
          <div className="lab-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Boxes className="w-4 h-4" />
                </div>
                <span className="font-semibold text-sm text-[#231b36]">
                  Live Resource Inventory
                </span>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/60">
                Conflict-Free
              </span>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#faf7ff] border border-purple-100/70">
                <div>
                  <p className="text-sm font-semibold text-[#231b36]">
                    MacBook Pro 16&quot; M3 Lab Unit
                  </p>
                  <p className="text-xs text-[#7f7597]">LAB-LAP-04 · AI &amp; Vision Lab</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                  In Use
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#faf7ff] border border-purple-100/70">
                <div>
                  <p className="text-sm font-semibold text-[#231b36]">
                    Epson EB-X49 3LCD Projector
                  </p>
                  <p className="text-xs text-[#7f7597]">LAB-PROJ-01 · Seminar Hall B</p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  Available
                </span>
              </div>
            </div>
          </div>

          <div className="lab-card p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CalendarCheck2 className="w-4 h-4" />
              </div>
              <span className="font-semibold text-sm text-[#231b36]">
                Automated Safeguards
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs text-[#665b7d]">
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#faf7ff]">
                <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>
                  Overlap detection blocks double-bookings at both request &amp;
                  approval stages.
                </span>
              </div>
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#faf7ff]">
                <Wrench className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>
                  Maintenance tickets lock damaged gear until technicians mark
                  it resolved.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
