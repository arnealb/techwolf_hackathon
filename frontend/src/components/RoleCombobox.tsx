import {
  useState,
  useRef,
  useCallback,
  useMemo,
  type KeyboardEvent,
} from "react";
import { ROLES, type Role } from "../data/roles";
import { filterAndScore } from "../utils/fuzzyMatch";
import { useClickOutside } from "../hooks/useClickOutside";

interface RoleComboboxProps {
  selected: Role | null;
  onChange: (role: Role | null) => void;
}

export function RoleCombobox({ selected, onChange }: RoleComboboxProps) {
  const [query, setQuery] = useState(selected?.name ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const scored = useMemo(
    () => filterAndScore(ROLES, query, (r) => r.name),
    [query],
  );

  const options = useMemo(() => scored.map((s) => s.item), [scored]);

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
    // If the user typed something that doesn't match any role, reset
    if (selected && query !== selected.name) {
      setQuery(selected.name);
    } else if (!selected) {
      setQuery("");
    }
  }, [selected, query]);

  useClickOutside(containerRef, close);

  function selectRole(role: Role) {
    onChange(role);
    setQuery(role.name);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  }

  function clearRole() {
    onChange(null);
    setQuery("");
    inputRef.current?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      close();
      return;
    }

    if (!isOpen || options.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next =
        activeIndex < options.length - 1 ? activeIndex + 1 : 0;
      setActiveIndex(next);
      scrollToOption(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev =
        activeIndex > 0 ? activeIndex - 1 : options.length - 1;
      setActiveIndex(prev);
      scrollToOption(prev);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < options.length) {
        selectRole(options[activeIndex]);
      }
    }
  }

  function scrollToOption(index: number) {
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector(
        `[data-option-index="${index}"]`,
      );
      el?.scrollIntoView({ block: "nearest" });
    });
  }

  const listboxId = "role-listbox";

  return (
    <div className="space-y-1.5">
      <label
        htmlFor="role-input"
        className="block text-sm font-medium text-text-primary"
      >
        Desired Role{" "}
        <span className="font-normal text-text-muted">(required)</span>
      </label>

      <div ref={containerRef} className="relative">
        <div
          className={`
            flex items-center rounded-xl border bg-surface
            transition-all duration-150
            ${
              isOpen
                ? "border-accent ring-2 ring-accent-ring shadow-sm"
                : "border-border hover:border-text-muted"
            }
          `}
        >
          <input
            ref={inputRef}
            id="role-input"
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0
                ? `role-option-${options[activeIndex]?.id}`
                : undefined
            }
            aria-autocomplete="list"
            autoComplete="off"
            placeholder="Search roles..."
            className="
              w-full rounded-xl border-none bg-transparent px-4 py-3 text-sm
              text-text-primary placeholder:text-text-muted outline-none
            "
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
              // If user is typing, clear the selection until they pick again
              if (selected && e.target.value !== selected.name) {
                onChange(null);
              }
            }}
            onFocus={() => {
              setIsOpen(true);
              // Select all text on focus for easy replacement
              if (selected) {
                inputRef.current?.select();
              }
            }}
            onKeyDown={handleKeyDown}
          />

          {selected && (
            <button
              type="button"
              aria-label="Clear role"
              className="
                mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center
                rounded-full text-text-muted
                transition-colors hover:bg-surface-secondary hover:text-text-secondary
                focus:outline-none focus:ring-2 focus:ring-accent-ring
              "
              onClick={clearRole}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <path d="M2 2l8 8M10 2l-8 8" />
              </svg>
            </button>
          )}
        </div>

        {/* Dropdown */}
        {isOpen && (
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label="Roles"
            className="
              absolute z-50 mt-1.5 max-h-64 w-full overflow-auto
              rounded-xl border border-border bg-surface shadow-lg
            "
          >
            {options.length === 0 ? (
              <li className="px-4 py-3 text-sm text-text-muted select-none">
                No results found
              </li>
            ) : (
              options.map((role, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={role.id}
                    id={`role-option-${role.id}`}
                    role="option"
                    aria-selected={isActive}
                    data-option-index={idx}
                    className={`
                      cursor-pointer px-4 py-2.5 text-sm transition-colors duration-75
                      ${
                        isActive
                          ? "bg-accent-light text-accent"
                          : "text-text-primary hover:bg-surface-secondary"
                      }
                    `}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectRole(role);
                    }}
                  >
                    {role.name}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
