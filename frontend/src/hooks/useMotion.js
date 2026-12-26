import { useEffect, useRef, useState } from 'react';

export function useInteractiveMotionAllowed() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      setAllowed(finePointer.matches && !reducedMotion.matches);
    };

    update();
    finePointer.addEventListener('change', update);
    reducedMotion.addEventListener('change', update);

    return () => {
      finePointer.removeEventListener('change', update);
      reducedMotion.removeEventListener('change', update);
    };
  }, []);

  return allowed;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
}

export function useCountUp(target, { duration = 360, decimals = 0 } = {}) {
  const reducedMotion = usePrefersReducedMotion();
  const parsed = Number(target);
  const numericTarget = Number.isFinite(parsed) ? parsed : 0;
  const [displayValue, setDisplayValue] = useState(
    reducedMotion || duration <= 0 ? numericTarget : 0
  );
  const hasAnimatedRef = useRef(false);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    if (reducedMotion || duration <= 0) {
      setDisplayValue(numericTarget);
      prevTargetRef.current = numericTarget;
      hasAnimatedRef.current = true;
      return undefined;
    }

    if (hasAnimatedRef.current && prevTargetRef.current === numericTarget) {
      return undefined;
    }

    const startValue = hasAnimatedRef.current ? prevTargetRef.current : 0;
    prevTargetRef.current = numericTarget;
    hasAnimatedRef.current = true;

    if (numericTarget === startValue) {
      setDisplayValue(numericTarget);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (numericTarget - startValue) * eased;
      const factor = Math.pow(10, decimals);
      setDisplayValue(Math.round(current * factor) / factor);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(numericTarget);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [numericTarget, duration, decimals, reducedMotion]);

  return displayValue;
}
