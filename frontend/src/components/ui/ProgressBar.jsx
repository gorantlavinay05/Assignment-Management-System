import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/useMotion.js';

const TONE_MAP = {
  primary: 'bg-primary',
  silver: 'bg-silver',
  success: 'bg-success',
  warning: 'bg-warning',
};

export default function ProgressBar({
  value = 0,
  tone = 'primary',
  height = 'h-1.5',
  label,
  className = '',
}) {
  const reducedMotion = usePrefersReducedMotion();
  const parsed = Number(value);
  const clamped = Number.isFinite(parsed)
    ? Math.min(100, Math.max(0, parsed))
    : 0;

  const [widthPct, setWidthPct] = useState(reducedMotion ? clamped : 0);

  useEffect(() => {
    if (reducedMotion) {
      setWidthPct(clamped);
      return undefined;
    }
    const id = requestAnimationFrame(() => {
      setWidthPct(clamped);
    });
    return () => cancelAnimationFrame(id);
  }, [clamped, reducedMotion]);

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
      className={`${height} w-full rounded-full bg-muted border border-border-subtle/40 overflow-hidden ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-350 ease-out ${
          TONE_MAP[tone] || TONE_MAP.primary
        }`}
        style={{ width: `${widthPct}%` }}
      />
    </div>
  );
}
