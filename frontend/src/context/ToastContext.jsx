import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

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
  info: {
    Icon: Info,
    iconClass: 'text-accent-fg',
    borderClass: 'border-accent-border',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description, variant = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      if (duration > 0) {
        setTimeout(() => dismissToast(id), duration);
      }
      return id;
    },
    [dismissToast]
  );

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
              role="status"
              className={`pointer-events-auto animate-toast-enter rounded-xl border bg-elevated/95 backdrop-blur-md shadow-xl px-4 py-3 flex items-start gap-3 ${tone.borderClass}`}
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
                className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-hover cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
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
