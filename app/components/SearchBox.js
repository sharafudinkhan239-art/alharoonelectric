"use client";

import Icon from "./Icon";

export default function SearchBox({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
  id,
  inputRef,
  autoFocus,
  ariaLabel,
}) {
  function handleKeyDown(e) {
    if (e.key === "Escape" && value) {
      e.preventDefault();
      onChange("");
    }
  }

  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
        <Icon name="search" size={18} />
      </span>
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        id={id}
        type="search"
        aria-label={ariaLabel || placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        spellCheck={false}
        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange("")}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition hover:text-slate-700"
        >
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}
