import { useEffect, useRef } from 'react';
import { useInteractiveMotionAllowed } from '../../hooks/useMotion.js';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [data-cursor="interactive"]';
const NATIVE_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

export default function CustomCursor() {
  const allowed = useInteractiveMotionAllowed();
  const cursorRef = useRef(null);

  useEffect(() => {
    if (!allowed || !cursorRef.current) return undefined;

    const el = cursorRef.current;
    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let isInteractive = false;
    let frameId;

    const render = () => {
      currentX += (targetX - currentX) * 0.24;
      currentY += (targetY - currentY) * 0.24;

      const size = isInteractive ? 28 : 14;
      const offset = size / 2;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.transform = `translate3d(${currentX - offset}px, ${currentY - offset}px, 0)`;
      el.style.opacity = visible ? '1' : '0';

      frameId = requestAnimationFrame(render);
    };

    const handleMouseMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;

      const target = e.target;
      if (target instanceof Element && target.closest(NATIVE_INPUT_SELECTOR)) {
        visible = false;
        isInteractive = false;
        return;
      }

      visible = true;
      isInteractive = Boolean(
        target instanceof Element && target.closest(INTERACTIVE_SELECTOR)
      );
      el.dataset.state = isInteractive ? 'interactive' : 'default';
    };

    const handleMouseLeave = () => {
      visible = false;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    frameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(frameId);
    };
  }, [allowed]);

  if (!allowed) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      data-state="default"
      className="fixed top-0 left-0 z-[9999] pointer-events-none rounded-full border border-primary/70 bg-primary/15 transition-[width,height,background-color,border-color,opacity] duration-150 ease-out data-[state=interactive]:border-primary data-[state=interactive]:bg-primary/25"
      style={{ opacity: 0, width: '14px', height: '14px' }}
    />
  );
}
