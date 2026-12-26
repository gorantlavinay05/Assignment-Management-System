import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/useMotion.js';
import AnimatedNumber from './AnimatedNumber.jsx';

export default function ProgressRing({
  value = 0,
  size = 52,
  strokeWidth = 4.5,
  label,
  tone = 'primary',
  className = '',
}) {
  const reducedMotion = usePrefersReducedMotion();
  const parsed = Number(value);
  const clamped = Number.isFinite(parsed)
    ? Math.min(100, Math.max(0, parsed))
    : 0;

  const [animatedPct, setAnimatedPct] = useState(reducedMotion ? clamped : 0);

  useEffect(() => {
    if (reducedMotion) {
      setAnimatedPct(clamped);
      return undefined;
    }
    const id = requestAnimationFrame(() => {
      setAnimatedPct(clamped);
    });
    return () => cancelAnimationFrame(id);
  }, [clamped, reducedMotion]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedPct / 100) * circumference;

  const strokeClass =
    tone === 'success' && clamped >= 100
      ? 'stroke-success'
      : 'stroke-primary';

  const decimals = !Number.isInteger(clamped) && clamped > 0 && clamped < 100 ? 1 : 0;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Completion percentage'}
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-border-subtle"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${strokeClass} transition-[stroke-dashoffset] duration-350 ease-out`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-semibold text-ink tabular-nums">
        <AnimatedNumber value={clamped} decimals={decimals} suffix="%" />
      </span>
    </div>
  );
}
