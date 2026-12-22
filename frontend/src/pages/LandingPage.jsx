import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  FolderKanban,
  Link2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getDefaultRouteForRole } from '../utils/formatters.js';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Admin & Student Portals',
    description:
      'Separate authenticated experiences powered by HttpOnly JWT cookies and server-side role authorization.',
  },
  {
    icon: Users,
    title: 'Student Group Management',
    description:
      'Students create teams, automatically become group leaders, and add teammates by email or institutional Student ID.',
  },
  {
    icon: FolderKanban,
    title: 'Targeted Assignment Distribution',
    description:
      'Admins publish and edit assignments for all students or selected groups inside atomic PostgreSQL transactions.',
  },
  {
    icon: Link2,
    title: 'Validated Drive Resource Links',
    description:
      'Strict HTTPS-only validation for Google Drive, Google Docs, OneDrive, and SharePoint links before publishing.',
  },
  {
    icon: CheckCircle2,
    title: 'Two-Step Submission Confirmation',
    description:
      'Students initiate confirmation, explicitly verify in a second modal step, and receive server-computed on-time or late status.',
  },
  {
    icon: BarChart3,
    title: 'Deduplicated Completion Analytics',
    description:
      'Admins track overview KPIs, group-wise progress, and individual student status without multi-group double counting.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Organize Groups & Publish Work',
    description:
      'Students form project groups by email or Student ID while admins create assignments targeted to all students or specific groups.',
  },
  {
    step: '02',
    title: 'Access Resources & Start Confirmation',
    description:
      'Students open the validated Google Drive, OneDrive, or SharePoint link, upload deliverables, and initiate Step 1 confirmation.',
  },
  {
    step: '03',
    title: 'Finalize & Monitor Progress',
    description:
      'Students lock in Step 2 confirmation, updating group progress bars and admin analytics across every cohort in real time.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user, loading } = useAuth();
  const dashboardPath = getDefaultRouteForRole(user?.role);

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex flex-col selection:bg-cyan-400/30 selection:text-white">
      {/* Top ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.22),rgba(34,211,238,0.06)_45%,transparent_75%)]"
      />

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B18]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-sm shadow-blue-600/30">
              <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Joineazy
            </span>
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300"
          >
            <a
              href="#features"
              className="hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 py-0.5"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 py-0.5"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {!loading && isAuthenticated && user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 transition-all shadow-sm shadow-blue-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-slate-800/80 border border-slate-700/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 transition-all shadow-sm shadow-blue-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4 hidden sm:inline" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" aria-hidden="true" />
                Institutional Assignment &amp; Group Platform
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Manage student groups, assignments, and{' '}
                <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                  verified submissions
                </span>{' '}
                in one workspace.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Joineazy gives faculty and students a structured system for targeted
                assignments, shared drive resources, irreversible two-step
                submission confirmations, and accurate cohort analytics.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {!loading && isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 transition-all shadow-lg shadow-blue-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 transition-all shadow-lg shadow-blue-600/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      Get Started
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#0D152B] text-slate-100 border border-slate-700 hover:border-cyan-400/60 hover:bg-[#111C38] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Two-step confirmation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Google Drive &amp; OneDrive links
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Group &amp; student analytics
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl border border-blue-500/25 bg-[#0B1224] p-2 shadow-2xl shadow-blue-950/70">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-tr from-blue-600/20 via-transparent to-cyan-400/20 blur-xl"
                />
                <img
                  src="/images/joineazy-hero.png"
                  alt="Joineazy SaaS dashboard interface with analytics cards and submission progress"
                  decoding="async"
                  fetchPriority="high"
                  className="relative w-full h-auto rounded-xl object-cover border border-slate-800/80"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="border-t border-slate-800/80 bg-[#080F20]/80 py-16 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Core Capabilities
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
                Built for academic accountability from group formation to grading
              </h2>
              <p className="text-sm sm:text-base text-slate-400 mt-3">
                Every workflow is backed by parameterized PostgreSQL transactions
                and strict role-based access control.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-slate-800 bg-[#0B1224] p-6 hover:border-blue-500/40 transition-colors"
                  >
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-600/15 border border-blue-500/30 text-cyan-300 mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="border-t border-slate-800/80 py-16 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                How It Works
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
                Three clear steps for students and faculty
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-800 bg-[#0B1224]/90 p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-blue-600/20 text-cyan-300 border border-blue-500/30">
                      STEP {item.step}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-white mt-4">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#050914]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
              <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-white">
                Joineazy
              </p>
              <p className="text-xs text-slate-400">
                Student, Group &amp; Assignment Management System
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <a href="#features" className="hover:text-cyan-300 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-cyan-300 transition-colors">
              How It Works
            </a>
            <Link to="/login" className="hover:text-cyan-300 transition-colors">
              Login
            </Link>
            <Link to="/register" className="hover:text-cyan-300 transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
