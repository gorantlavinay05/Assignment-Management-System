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
    <div className="min-h-screen bg-[#06070B] text-[#F8FAFC] flex flex-col selection:bg-[#8B5CF6]/30 selection:text-white">
      {/* Subtle silver ambient sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(201,205,213,0.06),transparent_70%)]"
      />

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#292B36] bg-[#111319]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#171923] border border-[#292B36] text-[#8B5CF6]">
              <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Joineazy
            </span>
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-[#C9CDD5]"
          >
            <a
              href="#features"
              className="hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded px-1 py-0.5"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded px-1 py-0.5"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {!loading && isAuthenticated && user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#8B5CF6] text-white hover:bg-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#C9CDD5] hover:text-[#F8FAFC] hover:bg-[#171923] border border-[#292B36] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#8B5CF6] text-white hover:bg-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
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
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#292B36] bg-[#111319] text-[#C9CDD5] text-xs font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" aria-hidden="true" />
                Institutional Assignment &amp; Group Platform
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC] leading-[1.12]">
                Manage student groups, assignments, and{' '}
                <span className="text-[#C9CDD5]">verified submissions</span>{' '}
                in one workspace.
              </h1>

              <p className="text-base sm:text-lg text-[#9296A3] leading-relaxed max-w-xl">
                Joineazy gives faculty and students a structured system for targeted
                assignments, shared drive resources, irreversible two-step
                submission confirmations, and accurate cohort analytics.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {!loading && isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#8B5CF6] text-white hover:bg-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                  >
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#8B5CF6] text-white hover:bg-[#7C3AED] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                    >
                      Get Started
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#171923] text-[#C9CDD5] border border-[#292B36] hover:text-[#F8FAFC] hover:border-[#C9CDD5]/35 hover:bg-[#1D202D] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#9296A3]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                  Two-step confirmation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                  Google Drive &amp; OneDrive links
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                  Group &amp; student analytics
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl border border-[#292B36] bg-[#111319] p-2 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(201,205,213,0.06)]">
                <img
                  src="/images/joineazy-hero.png"
                  alt="Joineazy SaaS dashboard interface with analytics cards and submission progress"
                  decoding="async"
                  fetchPriority="high"
                  className="relative w-full h-auto rounded-xl object-cover border border-[#292B36]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="border-t border-[#292B36] bg-[#111319]/75 py-16 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C9CDD5]">
                Core Capabilities
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-2">
                Built for academic accountability from group formation to grading
              </h2>
              <p className="text-sm sm:text-base text-[#9296A3] mt-3">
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
                    className="rounded-xl border border-[#292B36] bg-[#171923]/90 backdrop-blur-xs p-6 shadow-[inset_0_1px_0_rgba(201,205,213,0.05)] hover:border-[#C9CDD5]/30 transition-colors"
                  >
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#111319] border border-[#292B36] text-[#C9CDD5] mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-[#9296A3] mt-2 leading-relaxed">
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
          className="border-t border-[#292B36] py-16 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C9CDD5]">
                How It Works
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-2">
                Three clear steps for students and faculty
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#292B36] bg-[#171923]/90 p-6 shadow-[inset_0_1px_0_rgba(201,205,213,0.05)] flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-[#111319] text-[#C9CDD5] border border-[#292B36]">
                      STEP {item.step}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#F8FAFC] mt-4">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#9296A3] mt-2 leading-relaxed">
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
      <footer className="border-t border-[#292B36] bg-[#111319]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#171923] border border-[#292B36] text-[#8B5CF6]">
              <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                Joineazy
              </p>
              <p className="text-xs text-[#9296A3]">
                Student, Group &amp; Assignment Management System
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#C9CDD5]">
            <a href="#features" className="hover:text-[#F8FAFC] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#F8FAFC] transition-colors">
              How It Works
            </a>
            <Link to="/login" className="hover:text-[#F8FAFC] transition-colors">
              Login
            </Link>
            <Link to="/register" className="hover:text-[#F8FAFC] transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
