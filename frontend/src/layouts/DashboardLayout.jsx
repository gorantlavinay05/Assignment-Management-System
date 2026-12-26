import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS, ROLES } from '../utils/constants.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import CommandPalette from '../components/ui/CommandPalette.jsx';
import FloatingQuickActions from '../components/ui/FloatingQuickActions.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';

const STUDENT_NAV = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/student/groups', label: 'My Groups', icon: Users },
  { to: '/student/history', label: 'Confirmations', icon: History },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Analytics', icon: BarChart3, end: true },
  { to: '/admin/courses', label: 'Courses', icon: BookMarked },
  { to: '/admin/assignments', label: 'Assignments', icon: BookOpen },
  { to: '/admin/groups', label: 'Groups', icon: Users },
  { to: '/admin/students', label: 'Students', icon: GraduationCap },
];

const getSectionTitle = (pathname, isAdmin) => {
  if (pathname.startsWith('/admin/courses/')) return 'Course Details';
  if (pathname.startsWith('/admin/courses')) return 'Manage Courses';
  if (pathname.startsWith('/admin/assignments/')) return 'Assignment Analytics';
  if (pathname.startsWith('/admin/assignments')) return 'Manage Assignments';
  if (pathname.startsWith('/admin/groups')) return 'Groups Directory';
  if (pathname.startsWith('/admin/students')) return 'Students Directory';
  if (pathname.startsWith('/admin')) return 'Analytics Overview';
  if (pathname.startsWith('/student/courses/')) return 'Course Details';
  if (pathname.startsWith('/student/assignments/')) return 'Assignment Details';
  if (pathname.startsWith('/student/assignments')) return 'Assignments';
  if (pathname.startsWith('/student/groups')) return 'My Groups';
  if (pathname.startsWith('/student/history')) return 'Confirmation History';
  if (pathname.startsWith('/student')) return 'Dashboard';
  return isAdmin ? 'Admin Console' : 'Student Portal';
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const isAdmin = user?.role === ROLES.ADMIN;
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;
  const sectionTitle = getSectionTitle(location.pathname, isAdmin);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderNavLinks = (onNavigate) => (
    <div className="px-3 py-4 space-y-5">
      <div>
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-sidebar-muted">
          {isAdmin ? 'Admin Console' : 'Student Portal'}
        </p>
        <nav aria-label="Primary navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-white/[0.06] border-white/[0.06] text-sidebar-fg'
                      : 'border-transparent text-sidebar-muted hover:text-sidebar-fg hover:bg-white/[0.04]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary transition-all duration-200 origin-center ${
                        isActive ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-0'
                      }`}
                      aria-hidden="true"
                    />
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        isActive
                          ? 'text-primary'
                          : 'text-sidebar-muted group-hover:text-sidebar-fg group-hover:translate-x-0.5'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );

  const renderUserFooter = () => (
    <div className="p-3 border-t border-sidebar-border space-y-2.5">
      <div className="px-2.5 py-2 rounded-lg bg-white/[0.04] border border-sidebar-border flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-elevated border border-border-subtle text-silver flex items-center justify-center text-xs font-semibold shrink-0">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-sidebar-fg truncate">
            {user?.name}
          </p>
          <p className="text-[11px] text-sidebar-muted truncate">
            {user?.email}
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start text-sidebar-muted hover:text-sidebar-fg hover:bg-white/10"
        onClick={handleLogout}
        loading={loggingOut}
      >
        <LogOut className="w-4 h-4" aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-sidebar border-r border-sidebar-border">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-sidebar-border">
          <div className="w-7 h-7 rounded-lg bg-elevated border border-border-subtle text-primary flex items-center justify-center">
            <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-sidebar-fg">
            Joineazy
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>
        {renderUserFooter()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-50 lg:hidden flex transition-opacity duration-200 ease-out ${
          mobileOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
        <aside
          className={`relative w-64 max-w-[82vw] bg-sidebar h-full border-r border-sidebar-border flex flex-col z-10 transition-transform duration-220 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-14 px-4 flex items-center justify-between border-b border-sidebar-border">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-elevated border border-border-subtle text-primary flex items-center justify-center">
                <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="font-display text-base font-bold text-sidebar-fg">
                Joineazy
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              tabIndex={mobileOpen ? 0 : -1}
              className="p-1.5 rounded-lg text-sidebar-muted hover:text-sidebar-fg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {renderNavLinks(() => setMobileOpen(false))}
          </div>
          {renderUserFooter()}
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-sidebar/85 backdrop-blur-md border-b border-border-subtle px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-hover"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-ink-muted truncate">
              <span className="hidden sm:inline font-medium">
                {isAdmin ? 'Admin' : 'Student'}
              </span>
              <span className="hidden sm:inline opacity-40">/</span>
              <span className="font-display text-sm font-semibold text-ink truncate">
                {sectionTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-border-subtle bg-muted/60 hover:bg-hover text-xs text-ink-muted hover:text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Quick jump</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-surface border border-border-subtle rounded text-ink-muted">
                Ctrl K
              </kbd>
            </button>
            <ThemeToggle />
            <Badge tone={isAdmin ? 'brand' : 'neutral'} dot>
              {ROLE_LABELS[user?.role] || 'User'}
            </Badge>
            <span className="hidden sm:inline text-xs font-medium text-ink-muted">
              {user?.name}
            </span>
          </div>
        </header>

        <main
          key={location.pathname}
          className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-7 lg:pb-24 max-w-[1400px] w-full mx-auto animate-page-enter"
        >
          <Outlet />
        </main>
        <FloatingQuickActions role={user?.role} />
        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      </div>
    </div>
  );
}
