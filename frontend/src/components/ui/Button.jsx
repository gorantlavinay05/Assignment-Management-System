import { useRef } from 'react';
import { Check } from 'lucide-react';
import { useInteractiveMotionAllowed } from '../../hooks/useMotion.js';
import Spinner from './Spinner.jsx';

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-white hover:bg-primary-hover hover:shadow-[0_0_16px_-3px_rgba(139,92,246,0.45)] disabled:hover:shadow-none focus-visible:ring-primary border-primary/90 shadow-xs font-semibold',
  secondary:
    'bg-elevated text-silver border-border-subtle hover:text-ink hover:bg-hover hover:border-silver/30 focus-visible:ring-primary shadow-[inset_0_1px_0_rgba(201,205,213,0.05)]',
  danger:
    'bg-danger text-white hover:opacity-90 focus-visible:ring-danger border-danger shadow-xs',
  ghost:
    'bg-transparent text-ink-muted hover:text-ink hover:bg-hover focus-visible:ring-primary border-transparent',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  status = 'idle',
  disabled = false,
  magnetic = true,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}) {
  const isLoading = loading || status === 'loading';
  const isSuccess = !isLoading && status === 'success';
  const isDisabled = disabled || isLoading;
  const allowed = useInteractiveMotionAllowed();
  const btnRef = useRef(null);

  const handleMouseMove = (e) => {
    onMouseMove?.(e);
    if (!magnetic || !allowed || isDisabled || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 2.5;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 2.5;
    btnRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
  };

  const handleMouseLeave = (e) => {
    onMouseLeave?.(e);
    if (btnRef.current) {
      btnRef.current.style.transform = '';
    }
  };

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={isDisabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-flex items-center justify-center font-medium rounded-lg border transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 ease-out active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {isLoading && <Spinner size="sm" />}
      {isSuccess && (
        <Check
          className={`w-4 h-4 shrink-0 animate-check-pop ${
            variant === 'primary' || variant === 'danger' ? 'text-white' : 'text-success'
          }`}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
