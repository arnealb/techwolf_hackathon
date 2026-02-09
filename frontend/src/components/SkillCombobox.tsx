import {
  useState,
  useRef,
  useCallback,
  useMemo,
  type KeyboardEvent,
} from "react";
import { SKILLS, SKILL_CATEGORIES, type Skill } from "../data/skills";
import { filterAndScore } from "../utils/fuzzyMatch";
import { useClickOutside } from "../hooks/useClickOutside";

interface SkillComboboxProps {
  selected: Skill[];
  onChange: (skills: Skill[]) => void;
}

export function SkillCombobox({ selected, onChange }: SkillComboboxProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIds = useMemo(
    () => new Set(selected.map((s) => s.id)),
    [selected],
  );

  const available = useMemo(
    () => SKILLS.filter((s) => !selectedIds.has(s.id)),
    [selectedIds],
  );

  const scored = useMemo(
    () => filterAndScore(available, query, (s) => s.name),
    [available, query],
  );

  // Group filtered results by category, preserving category order
  const grouped = useMemo(() => {
    const map = new Map<string, Skill[]>();
    for (const { item } of scored) {
      const group = map.get(item.category) ?? [];
      group.push(item);
      map.set(item.category, group);
    }
    // Return in defined category order
    const result: { category: string; skills: Skill[] }[] = [];
    for (const cat of SKILL_CATEGORIES) {
      const skills = map.get(cat);
      if (skills?.length) result.push({ category: cat, skills });
    }
    return result;
  }, [scored]);

  // Flat list for keyboard navigation
  const flatOptions = useMemo(
    () => grouped.flatMap((g) => g.skills),
    [grouped],
  );

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  useClickOutside(containerRef, close);

  function selectSkill(skill: Skill) {
    onChange([...selected, skill]);
    setQuery("");
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  function removeSkill(id: string) {
    onChange(selected.filter((s) => s.id !== id));
    inputRef.current?.focus();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      close();
      return;
    }

    if (
      e.key === "Backspace" &&
      query === "" &&
      selected.length > 0
    ) {
      removeSkill(selected[selected.length - 1].id);
      return;
    }

    if (!isOpen || flatOptions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next =
        activeIndex < flatOptions.length - 1 ? activeIndex + 1 : 0;
      setActiveIndex(next);
      scrollToOption(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev =
        activeIndex > 0 ? activeIndex - 1 : flatOptions.length - 1;
      setActiveIndex(prev);
      scrollToOption(prev);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flatOptions.length) {
        selectSkill(flatOptions[activeIndex]);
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

  // Build a flat index counter for rendering
  let flatIdx = 0;

  const listboxId = "skill-listbox";

  return (
    <div className="space-y-1.5">
      <label
        htmlFor="skill-input"
        className="block text-sm font-medium text-text-primary"
      >
        Skills{" "}
        <span className="font-normal text-text-muted">
          (minimum 3)
        </span>
      </label>

      <div ref={containerRef} className="relative">
        {/* Input container with chips */}
        <div
          className={`
            flex flex-wrap items-center gap-1.5 rounded-xl border bg-surface px-3 py-2
            transition-all duration-150
            ${
              isOpen
                ? "border-accent ring-2 ring-accent-ring shadow-sm"
                : "border-border hover:border-text-muted"
            }
          `}
          onClick={() => inputRef.current?.focus()}
        >
          {selected.map((skill) => (
            <span
              key={skill.id}
              className="
                inline-flex items-center gap-1 rounded-lg bg-chip-bg px-2.5 py-1
                text-xs font-medium text-chip-text
                transition-colors duration-100 select-none
              "
            >
              {skill.name}
              <button
                type="button"
                aria-label={`Remove ${skill.name}`}
                className="
                  ml-0.5 inline-flex h-4 w-4 items-center justify-center
                  rounded-full text-chip-remove/60
                  transition-colors hover:bg-accent/10 hover:text-chip-remove
                  focus:outline-none focus:ring-2 focus:ring-accent-ring
                "
                onClick={(e) => {
                  e.stopPropagation();
                  removeSkill(skill.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" || e.key === "Delete") {
                    e.preventDefault();
                    removeSkill(skill.id);
                  }
                }}
              >
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="M2 2l6 6M8 2l-6 6" />
                </svg>
              </button>
            </span>
          ))}

          <input
            ref={inputRef}
            id="skill-input"
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0
                ? `skill-option-${flatOptions[activeIndex]?.id}`
                : undefined
            }
            aria-autocomplete="list"
            autoComplete="off"
            placeholder={
              selected.length === 0 ? "Search skills..." : ""
            }
            className="
              min-w-[120px] flex-1 border-none bg-transparent py-1 text-sm
              text-text-primary placeholder:text-text-muted
              outline-none
            "
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
          />
        </div>

        {/* Dropdown */}
        {isOpen && (
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label="Skills"
            className="
              absolute z-50 mt-1.5 max-h-64 w-full overflow-auto
              rounded-xl border border-border bg-surface shadow-lg
              scrollbar-thin
            "
          >
            {grouped.length === 0 ? (
              <li className="px-4 py-3 text-sm text-text-muted select-none">
                No results found
              </li>
            ) : (
              grouped.map((group) => {
                const items = group.skills.map((skill) => {
                  const idx = flatIdx++;
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={skill.id}
                      id={`skill-option-${skill.id}`}
                      role="option"
                      aria-selected={isActive}
                      data-option-index={idx}
                      className={`
                        cursor-pointer px-4 py-2 text-sm transition-colors duration-75
                        ${
                          isActive
                            ? "bg-accent-light text-accent"
                            : "text-text-primary hover:bg-surface-secondary"
                        }
                      `}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault(); // keep focus on input
                        selectSkill(skill);
                      }}
                    >
                      {skill.name}
                    </li>
                  );
                });

                return (
                  <li key={group.category} role="presentation">
                    <div className="sticky top-0 border-b border-border/50 bg-surface-secondary px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      {group.category}
                    </div>
                    <ul role="group" aria-label={group.category}>
                      {items}
                    </ul>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {selected.length > 0 && selected.length < 3 && (
        <p className="text-xs text-error" role="alert">
          Select at least {3 - selected.length} more skill
          {3 - selected.length > 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
