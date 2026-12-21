import { useCountUp } from '../../hooks/useMotion.js';

export default function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  className = '',
}) {
  const animated = useCountUp(value, { duration: 550, decimals });
  const formatted =
    decimals > 0
      ? Number.isInteger(animated)
        ? animated
        : animated.toFixed(decimals)
      : Math.round(animated);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
}
