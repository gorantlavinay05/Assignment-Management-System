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
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);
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
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const count = actions.length;
        const activeIndex = itemRefs.current.findIndex(
          (el) => el === document.activeElement
        );
        const nextIndex =
          e.key === 'ArrowDown'
            ? (activeIndex + 1) % count
            : (activeIndex - 1 + count) % count;
        itemRefs.current[nextIndex]?.focus();
      }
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
  }, [open, actions.length]);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5"
    >
      <div
        id="quick-actions-menu"
        role="menu"
        aria-label="Quick actions"
        aria-hidden={!open}
        className={`w-56 rounded-xl border border-border-subtle bg-surface/95 backdrop-blur-md shadow-[0_16px_40px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(201,205,213,0.06)] p-1.5 origin-bottom-right transition-[opacity,transform] duration-180 ease-out ${
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 translate-y-1.5 pointer-events-none'
        }`}
      >
        <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          Quick Actions
        </p>
        {actions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                setOpen(false);
                action.onClick();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-ink hover:bg-hover hover:text-silver transition-colors duration-150 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Icon className="w-3.5 h-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="quick-actions-menu"
        aria-label={open ? 'Close quick actions' : 'Open quick actions'}
        className={`w-11 h-11 rounded-full bg-elevated/95 backdrop-blur-md text-silver shadow-[0_8px_24px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(201,205,213,0.08)] border transition-all duration-200 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
          open
            ? 'border-primary/70 text-primary rotate-90'
            : 'border-border-subtle hover:border-primary/50 hover:text-ink'
        }`}
      >
        {open ? (
          <X className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Zap className="w-4 h-4 text-primary" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
