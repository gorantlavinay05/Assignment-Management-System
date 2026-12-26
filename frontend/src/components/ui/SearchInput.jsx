import { Search, X } from 'lucide-react';

export default function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  'aria-label': ariaLabel = 'Search',
  expandOnFocus = true,
  className = '',
}) {
  const hasValue = Boolean(value && String(value).length > 0);

  const handleClear = () => {
    if (onClear) {
      onClear();
    } else if (onChange) {
      onChange({ target: { value: '' } });
    }
  };

  return (
    <div
      className={`group relative flex items-center rounded-lg border border-border-subtle bg-input-bg transition-[width,border-color,box-shadow] duration-250 ease-out focus-within:border-silver/60 focus-within:ring-2 focus-within:ring-silver/15 ${
        expandOnFocus
          ? 'w-full sm:w-56 sm:focus-within:w-72'
          : 'w-full'
      } ${className}`}
    >
      <Search
        className="w-4 h-4 text-ink-muted group-focus-within:text-silver transition-colors duration-200 absolute left-3 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="w-full h-9 pl-9 pr-8 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {hasValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2 p-1 rounded-md text-ink-muted hover:text-ink hover:bg-hover transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
