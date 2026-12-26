import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_MAP = {
  success: {
    Icon: CheckCircle2,
    iconClass: 'text-success',
    borderClass: 'border-success-border',
  },
  error: {
    Icon: AlertCircle,
    iconClass: 'text-danger',
    borderClass: 'border-danger-border',
  },
  warning: {
    Icon: AlertTriangle,
    iconClass: 'text-warning',
    borderClass: 'border-warning-border',
  },
  info: {
    Icon: Info,
    iconClass: 'text-silver',
    borderClass: 'border-border-subtle',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (entry) {
      clearTimeout(entry.autoTimer);
      clearTimeout(entry.exitTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissToast = useCallback(
    (id) => {
      const entry = timersRef.current.get(id);
      if (entry?.autoTimer) {
        clearTimeout(entry.autoTimer);
      }
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
      );
      const exitTimer = setTimeout(() => {
        removeToast(id);
      }, 180);
      timersRef.current.set(id, { ...entry, exitTimer });
    },
    [removeToast]
  );

  const showToast = useCallback(
    ({ title, description, variant = 'info', duration = 4000 }) => {
      const normalizedVariant = TONE_MAP[variant] ? variant : 'info';
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      let added = false;
      setToasts((prev) => {
        const duplicate = prev.some(
          (t) =>
            !t.exiting &&
            t.title === title &&
            t.description === description &&
            t.variant === normalizedVariant
        );
        if (duplicate) return prev;
        added = true;
        return [
          ...prev.slice(-3),
          { id, title, description, variant: normalizedVariant, exiting: false },
        ];
      });

      if (added && duration > 0) {
        const autoTimer = setTimeout(() => dismissToast(id), duration);
        timersRef.current.set(id, { autoTimer });
      }
      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((entry) => {
        clearTimeout(entry.autoTimer);
        clearTimeout(entry.exitTimer);
      });
      map.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed top-16 left-4 right-4 sm:left-auto sm:right-5 z-50 flex flex-col gap-2.5 sm:w-88 pointer-events-none"
      >
        {toasts.map((toast) => {
          const tone = TONE_MAP[toast.variant] || TONE_MAP.info;
          const Icon = tone.Icon;
          return (
            <div
              key={toast.id}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto rounded-xl border bg-elevated/92 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(201,205,213,0.08)] px-4 py-3 flex items-start gap-3 ${
                toast.exiting ? 'animate-toast-exit' : 'animate-toast-enter'
              } ${tone.borderClass}`}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${tone.iconClass}`}
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <p className="text-xs font-semibold text-ink">{toast.title}</p>
                )}
                {toast.description && (
                  <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
