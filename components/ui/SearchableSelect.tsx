"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "./Icons";

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
  code?: string;
}

interface SearchableSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Render the selected option's 3-letter station code prefix inside the field. */
  showCodePrefix?: boolean;
}

export function SearchableSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Type to search…",
  disabled = false,
  loading = false,
  showCodePrefix = false,
}: SearchableSelectProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef<HTMLLIElement>(null);

  const selectedOption = value ? options.find((option) => option.value === value) : undefined;
  const selectedLabel = selectedOption?.label ?? "";

  const normalizedQuery = (query ?? "").trim().toLocaleLowerCase();
  const visibleOptions = options.filter((option) => {
    if (!normalizedQuery) return true;
    return (
      option.label.toLocaleLowerCase().includes(normalizedQuery) ||
      (option.subtitle ?? "").toLocaleLowerCase().includes(normalizedQuery) ||
      (option.code ?? "").toLocaleLowerCase().includes(normalizedQuery)
    );
  });

  const active = Math.min(activeIndex, visibleOptions.length - 1);
  const expanded = open && !disabled && !loading;

  useEffect(() => {
    if (expanded) activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [expanded, active]);

  function choose(option: SelectOption) {
    onChange(option.value);
    setQuery(null);
    setOpen(false);
  }

  return (
    <div className="relative">
      <div className="relative flex items-center">
        {showCodePrefix && selectedOption?.code && !(expanded && query !== null) && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 rounded bg-paper-muted px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-ink"
          >
            {selectedOption.code}
          </span>
        )}
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          aria-busy={loading}
          autoComplete="off"
          disabled={disabled || loading}
          placeholder={loading ? "Loading…" : expanded ? searchPlaceholder : placeholder}
          value={expanded && query !== null ? query : selectedLabel}
          className={`input pr-9 ${
            showCodePrefix && selectedOption?.code && !(expanded && query !== null)
              ? "pl-14"
              : ""
          }`}
          onFocus={(event) => {
            setQuery(null);
            setActiveIndex(0);
            setOpen(true);
            event.currentTarget.select();
          }}
          onBlur={() => {
            setOpen(false);
            setQuery(null);
          }}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => {
                if (!expanded) return event.key === "ArrowDown" ? 0 : visibleOptions.length - 1;
                return event.key === "ArrowDown"
                  ? Math.min(index + 1, visibleOptions.length - 1)
                  : Math.max(index - 1, 0);
              });
            } else if (event.key === "Enter" && expanded) {
              event.preventDefault();
              if (active >= 0) choose(visibleOptions[active]);
            } else if (event.key === "Escape" && expanded) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
              setQuery(null);
            }
          }}
        />
        <IconChevronDown
          className={`pointer-events-none absolute right-3 h-4 w-4 text-ink-caption transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </div>

      {expanded && (
        <ul
          id={listId}
          role="listbox"
          className="animate-fade-in absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-line-strong bg-surface p-1 shadow-[0_8px_24px_rgba(20,23,31,0.08)]"
        >
          {visibleOptions.length === 0 ? (
            <li role="presentation" className="px-3 py-2.5 text-sm text-ink-caption">
              <span role="status">No matching options</span>
            </li>
          ) : (
            visibleOptions.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === active;
              return (
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  ref={isActive ? activeRef : null}
                  role="option"
                  aria-selected={isSelected}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive ? "bg-paper text-ink" : "text-ink-secondary"
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => choose(option)}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {option.code && (
                      <span className="w-9 shrink-0 rounded bg-paper-muted py-0.5 text-center font-mono text-[10px] font-bold tracking-wider text-ink">
                        {option.code}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className={`truncate ${isSelected ? "font-semibold text-ink" : "font-medium text-ink"}`}>
                        {option.label}
                      </p>
                      {option.subtitle && (
                        <p className="truncate text-xs text-ink-caption">{option.subtitle}</p>
                      )}
                    </div>
                  </div>
                  {isSelected && <IconCheck className="h-4 w-4 shrink-0 text-signal" />}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
