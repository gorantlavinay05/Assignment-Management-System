import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`relative inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
        isDark
          ? 'bg-primary/25 border-primary/50'
          : 'bg-elevated border-border-subtle'
      } ${className}`}
    >
      <span
        className={`flex items-center justify-center w-5.5 h-5.5 rounded-full shadow-xs transition-transform duration-200 ease-out ${
          isDark
            ? 'translate-x-5 bg-primary text-white'
            : 'translate-x-0 bg-silver/90 text-canvas'
        }`}
      >
        {isDark ? (
          <Moon className="w-3 h-3" aria-hidden="true" />
        ) : (
          <Sun className="w-3 h-3" aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
