import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardList,
  CornerDownLeft,
  GraduationCap,
  History,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { ROLES } from '../../utils/constants.js';

const ADMIN_COMMANDS = [
  {
    id: 'admin-overview',
    label: 'Analytics Overview',
    section: 'Navigation',
    keywords: 'admin dashboard analytics overview metrics',
    path: '/admin',
    icon: BarChart3,
  },
  {
    id: 'admin-courses',
    label: 'Manage Courses',
    section: 'Navigation',
    keywords: 'admin courses enrollments professor',
    path: '/admin/courses',
    icon: BookMarked,
  },
  {
    id: 'admin-assignments',
    label: 'Manage Assignments',
    section: 'Navigation',
    keywords: 'admin assignments list edit',
    path: '/admin/assignments',
    icon: BookOpen,
  },
  {
    id: 'admin-create-assignment',
    label: 'Create New Assignment',
    section: 'Actions',
    keywords: 'new create assignment post',
    path: '/admin/assignments?create=1',
    icon: Plus,
  },
  {
    id: 'admin-groups',
    label: 'Groups Directory',
    section: 'Navigation',
    keywords: 'groups teams directory read-only',
    path: '/admin/groups',
    icon: Users,
  },
  {
    id: 'admin-students',
    label: 'Students Directory',
    section: 'Navigation',
    keywords: 'students directory progress confirmations',
    path: '/admin/students',
    icon: GraduationCap,
  },
];

const STUDENT_COMMANDS = [
  {
    id: 'student-dashboard',
    label: 'Student Dashboard',
    section: 'Navigation',
    keywords: 'student home dashboard deadlines',
    path: '/student',
    icon: LayoutDashboard,
  },
  {
    id: 'student-assignments',
    label: 'Assignments',
    section: 'Navigation',
    keywords: 'assignments tasks due date onedrive',
    path: '/student/assignments',
    icon: ClipboardList,
  },
  {
    id: 'student-groups',
    label: 'My Groups',
    section: 'Navigation',
    keywords: 'groups team members leader create',
    path: '/student/groups',
    icon: Users,
  },
  {
    id: 'student-history',
    label: 'Confirmation History',
    section: 'Navigation',
    keywords: 'history confirmations late on-time',
    path: '/student/history',
    icon: History,
  },
];

const highlightMatch = (text, query) => {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark className="bg-accent text-accent-fg rounded px-0.5 font-semibold">
        {match}
      </mark>
      {after}
    </>
  );
};

export default function CommandPalette({ open, onOpenChange }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [queryText, setQueryText] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const previousFocusRef = useRef(null);

  const roleCommands = useMemo(() => {
    if (!user) return [];
    const base =
      user.role === ROLES.ADMIN ? ADMIN_COMMANDS : STUDENT_COMMANDS;
    return [
      ...base,
      {
        id: 'toggle-theme',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        section: 'Preferences',
        keywords: 'theme dark light mode appearance',
        icon: isDark ? Sun : Moon,
        action: toggleTheme,
      },
    ];
  }, [user, isDark, toggleTheme]);

  const filteredCommands = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return roleCommands;
    return roleCommands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.keywords.toLowerCase().includes(q) ||
        cmd.section.toLowerCase().includes(q)
    );
  }, [roleCommands, queryText]);

  useEffect(() => {
    setActiveIndex(0);
  }, [queryText, open]);

  // Global Ctrl+K / Cmd+K listener (disabled inside editable fields)
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const target = e.target;
        const isEditable =
          target instanceof HTMLElement &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);

        if (isEditable && !open) return;

        e.preventDefault();
        onOpenChange(!open);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [open, onOpenChange]);

  // Focus management when opening/closing
  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement;
      setQueryText('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (previousFocusRef.current instanceof HTMLElement) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  const executeCommand = (cmd) => {
    if (!cmd) return;
    onOpenChange(false);
    if (cmd.action) {
      cmd.action();
    } else if (cmd.path) {
      navigate(cmd.path);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onOpenChange(false);
      return;
    }
    if (filteredCommands.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(filteredCommands[activeIndex]);
    }
  };

  if (!open || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-[2px] animate-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border-subtle bg-elevated shadow-2xl overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Bar */}
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-border-subtle">
          <Search
            className="w-4 h-4 text-ink-muted shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={
              filteredCommands[activeIndex]
                ? `cmd-${filteredCommands[activeIndex].id}`
                : undefined
            }
            placeholder="Search destinations or actions..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-hover cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-ink-muted bg-muted border border-border-subtle rounded">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div
          id="command-palette-list"
          role="listbox"
          className="max-h-72 overflow-y-auto p-2 space-y-1"
        >
          {filteredCommands.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-muted">
              No matching destinations for &ldquo;{queryText}&rdquo;.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={cmd.id}
                  id={`cmd-${cmd.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeCommand(cmd)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer text-left ${
                    isSelected
                      ? 'bg-accent text-ink'
                      : 'text-ink-muted hover:bg-hover hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-accent-fg' : 'text-ink-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-medium truncate">
                      {highlightMatch(cmd.label, queryText)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] uppercase tracking-wider text-ink-muted">
                      {cmd.section}
                    </span>
                    {isSelected && (
                      <CornerDownLeft
                        className="w-3.5 h-3.5 text-accent-fg"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
