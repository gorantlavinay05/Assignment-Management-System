import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  GraduationCap,
  History,
  Plus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { ROLES } from '../../utils/constants.js';

export default function FloatingQuickActions({ role }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const isAdmin = role === ROLES.ADMIN;

  const actions = isAdmin
    ? [
        {
          label: 'Create Assignment',
          icon: Plus,
          onClick: () => navigate('/admin/assignments?create=1'),
        },
        {
          label: 'Analytics Overview',
          icon: BarChart3,
          onClick: () => navigate('/admin'),
        },
        {
          label: 'Students Directory',
          icon: GraduationCap,
          onClick: () => navigate('/admin/students'),
        },
      ]
    : [
        {
          label: 'Browse Assignments',
          icon: ClipboardList,
          onClick: () => navigate('/student/assignments'),
        },
        {
          label: 'My Groups',
          icon: Users,
          onClick: () => navigate('/student/groups'),
        },
        {
          label: 'Confirmation History',
          icon: History,
          onClick: () => navigate('/student/history'),
        },
      ];

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5"
    >
      {open && (
        <div
          id="quick-actions-menu"
          role="menu"
          aria-label="Quick actions"
          className="w-56 rounded-xl border border-border-subtle bg-elevated/95 backdrop-blur-md shadow-xl p-1.5 animate-toast-enter"
        >
          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Quick Actions
          </p>
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  action.onClick();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-ink hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="quick-actions-menu"
        aria-label={open ? 'Close quick actions' : 'Open quick actions'}
        className="w-11 h-11 rounded-full bg-primary text-primary-fg shadow-lg border border-primary-hover hover:bg-primary-hover transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        {open ? (
          <X className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Zap className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
