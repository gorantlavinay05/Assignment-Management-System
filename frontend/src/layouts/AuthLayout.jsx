import { BookOpenCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
        <ThemeToggle />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(201,205,213,0.07),transparent_70%)]"
      />
      <div className="relative sm:mx-auto sm:w-full sm:max-w-[420px] text-center mb-6">
        <Link
          to="/"
          className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-elevated border border-border-subtle text-primary shadow-[inset_0_1px_0_rgba(201,205,213,0.08)] mb-3 hover:border-silver/35 transition-colors"
        >
          <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
          Joineazy
        </h1>
        <p className="text-xs text-ink-muted mt-1">
          Institutional Assignment &amp; Group Management
        </p>
      </div>

      <main className="relative sm:mx-auto sm:w-full sm:max-w-[420px]">
        <div className="bg-surface rounded-2xl border border-border-subtle shadow-[0_16px_48px_-12px_rgba(2,6,23,0.65)] p-6 sm:p-7">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
