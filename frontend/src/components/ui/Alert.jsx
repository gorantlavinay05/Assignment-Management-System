import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const STYLES = {
  info: {
    box: 'bg-accent border-accent-border text-ink',
    Icon: Info,
  },
  success: {
    box: 'bg-success-bg border-success-border text-success',
    Icon: CheckCircle2,
  },
  warning: {
    box: 'bg-warning-bg border-warning-border text-warning',
    Icon: AlertTriangle,
  },
  error: {
    box: 'bg-danger-bg border-danger-border text-danger',
    Icon: AlertCircle,
  },
};

export default function Alert({
  variant = 'info',
  title,
  children,
  className = '',
}) {
  const { box, Icon } = STYLES[variant] || STYLES.info;

  return (
    <div
      role="alert"
      className={`rounded-lg border p-3.5 flex items-start gap-3 text-sm ${box} ${className}`}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="space-y-0.5">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="text-xs leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  );
}
