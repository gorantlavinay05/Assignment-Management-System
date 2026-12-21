import { useRef } from 'react';
import { useInteractiveMotionAllowed } from '../../hooks/useMotion.js';

export default function InteractiveCard({
  children,
  tilt = true,
  className = '',
  ...props
}) {
  const allowed = useInteractiveMotionAllowed();
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!allowed || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cardRef.current.style.setProperty('--spot-x', `${x}px`);
    cardRef.current.style.setProperty('--spot-y', `${y}px`);

    if (tilt) {
      const px = (x / rect.width - 0.5) * 2;
      const py = (y / rect.height - 0.5) * 2;
      const rotateY = px * 2.5;
      const rotateX = -py * 2.5;
      cardRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(
        2
      )}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-1px)`;
    }
  };

  const handleMouseLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`spotlight-card transition-[transform,box-shadow,border-color,background-color] duration-200 ease-out hover:border-ink-muted/40 hover:shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
