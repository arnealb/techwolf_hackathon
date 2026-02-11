import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getVacancyRecs,
  getVacancyExplanation,
  vacancyFollowup,
} from "../services/api";
import type { VacancyRec } from "../services/api";
import type { Role } from "../data/roles";
import type { Skill } from "../data/skills";
import { COMPANY_TYPES } from "../data/companyTypes";
import type { CompanyPreference } from "../data/companyTypes";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

const PAGE_SIZE = 10;
const LOAD_MORE_SIZE = 20;

export function VacancyFinderPage() {
  const navigate = useNavigate();
  const role = read<Role>("sm_role");
  const skills = read<Skill[]>("sm_skills") ?? [];
  const selectedTitles = read<string[]>("sm_selected_titles") ?? [];
  const experience = read<string>("sm_experience") ?? "";
  const companyPref = read<CompanyPreference>("sm_company_pref");
  const companyLabel = companyPref?.typeId
    ? (COMPANY_TYPES.find((c) => c.id === companyPref.typeId)?.label ??
        companyPref.typeId) +
      (companyPref.clarification ? ` (${companyPref.clarification})` : "")
    : "";

  const skillNames = skills.map((s) => s.name);

  function readAddedSkills(): string[] {
    try {
      const raw = localStorage.getItem("sm_added_skills");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  const addedSkills = readAddedSkills();

  const [items, setItems] = useState<VacancyRec[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broaden, setBroaden] = useState(false);

  // saved identifiers
  const [saved, setSaved] = useState<Set<string>>(() => {
    const raw = localStorage.getItem("sm_saved_vacancies");
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  });

  // per-card AI explanation
  const [explains, setExplains] = useState<
    Record<string, { loading: boolean; text: string | null; ai: boolean }>
  >({});

  // per-card follow-up chat
  const [chatOpen, setChatOpen] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<
    Record<string, { role: "user" | "ai"; text: string }[]>
  >({});
  const [chatLoading, setChatLoading] = useState(false);

  // ---- data fetching ----

  async function fetchPage(offset: number, limit: number, append: boolean) {
    if (!role) return;
    // Always read added skills fresh from localStorage
    const currentAddedSkills = readAddedSkills();
    const setter = append ? setLoadingMore : setLoading;
    setter(true);
    try {
      const data = await getVacancyRecs({
        userSkills: skillNames,
        selectedTitles,
        addedSkills: currentAddedSkills,
        experience,
        companyPreference: companyLabel,
        broaden,
        offset,
        limit,
      });
      setItems((prev) => (append ? [...prev, ...data.vacancies] : data.vacancies));
      setTotal(data.total);
      setHasMore(data.has_more);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setter(false);
    }
  }

  useEffect(() => {
    if (!role || selectedTitles.length === 0) return;
    setItems([]);
    fetchPage(0, PAGE_SIZE, false);
  }, [broaden]);

  // ---- save / export ----

  function toggleSave(id: string) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem("sm_saved_vacancies", JSON.stringify([...next]));
      return next;
    });
  }

  function exportCSV() {
    const rows = items.map((v) =>
      [
        v.enriched_title,
        v.org,
        v.location,
        `${Math.round(v.fit_score * 100)}%`,
        v.matched_skills.join("; "),
        (v.added_matched_skills ?? []).join("; "),
        v.gap_skills.join("; "),
        v.apply_url,
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv =
      '"Title","Company","Location","Fit","Matched Skills","Added Skills","Gap Skills","Apply URL"\n' +
      rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "skillmatch-vacancies.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---- AI explain ----

  function handleExplain(id: string) {
    if (explains[id]?.text) return; // already fetched
    setExplains((p) => ({ ...p, [id]: { loading: true, text: null, ai: false } }));
    getVacancyExplanation(id, skillNames, role!.name, experience, companyLabel)
      .then((d) =>
        setExplains((p) => ({
          ...p,
          [id]: { loading: false, text: d.explanation, ai: d.ai },
        })),
      )
      .catch(() =>
        setExplains((p) => ({
          ...p,
          [id]: { loading: false, text: "Failed to load.", ai: false },
        })),
      );
  }

  // ---- AI follow-up ----

  function handleFollowup(id: string) {
    if (!chatInput.trim()) return;
    const q = chatInput.trim();
    setChatInput("");
    setChatMessages((p) => ({
      ...p,
      [id]: [...(p[id] ?? []), { role: "user", text: q }],
    }));
    setChatLoading(true);
    vacancyFollowup(id, q, skillNames, role!.name, experience, companyLabel)
      .then((d) => {
        setChatMessages((p) => ({
          ...p,
          [id]: [...(p[id] ?? []), { role: "ai", text: d.answer }],
        }));
      })
      .catch(() => {
        setChatMessages((p) => ({
          ...p,
          [id]: [
            ...(p[id] ?? []),
            { role: "ai", text: "Failed to get a response." },
          ],
        }));
      })
      .finally(() => setChatLoading(false));
  }

  // ---- guards ----

  if (!role || selectedTitles.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-secondary p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-text-primary">Missing data</h1>
          <p className="mt-2 text-sm text-text-secondary">
            Complete the earlier steps first.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Start over
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface-secondary">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="text-lg font-semibold text-text-primary">SkillMatch</span>
          </div>
          <span className="text-xs font-medium text-text-muted">
            Step 5 — Vacancies
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Title + controls */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
              Vacancies for you
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              {total} individual listings ranked by fit
              {broaden ? " (broadened)" : ""}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Broaden toggle */}
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-text-secondary">
              <span
                role="switch"
                aria-checked={broaden}
                tabIndex={0}
                onClick={() => setBroaden((b) => !b)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") setBroaden((b) => !b);
                }}
                className={`
                  relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors
                  ${broaden ? "bg-accent" : "bg-border"}
                `}
              >
                <span
                  className={`
                    pointer-events-none inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white shadow transition-transform
                    ${broaden ? "translate-x-4" : "translate-x-0.5"}
                  `}
                />
              </span>
              Broaden search
            </label>

            {/* Export CSV */}
            <button
              type="button"
              onClick={exportCSV}
              disabled={items.length === 0}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-secondary disabled:opacity-40"
            >
              Export CSV
            </button>
            {/* Print / PDF */}
            <button
              type="button"
              onClick={() => window.print()}
              disabled={items.length === 0}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-secondary disabled:opacity-40"
            >
              PDF
            </button>
          </div>
        </div>

        {/* Added skills banner */}
        {addedSkills.length > 0 && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
            <p className="text-sm text-blue-700">
              <strong>Added skills:</strong>{" "}
              {addedSkills.join(", ")}
            </p>
            <p className="mt-0.5 text-xs text-blue-600">
              These skills boost your fit scores. Manage them on the Skill Gap page.
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
            <p className="mt-4 text-sm text-text-secondary">
              Finding your best vacancy matches...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-error/30 bg-red-50 p-6 text-sm text-error">
            {error}
          </div>
        )}

        {/* Cards */}
        {!loading && items.length > 0 && (
          <div className="space-y-4">
            {items.map((v, i) => {
              const isSaved = saved.has(v.identifier);
              const expl = explains[v.identifier];
              const isChatOpen = chatOpen === v.identifier;
              const msgs = chatMessages[v.identifier] ?? [];

              return (
                <div
                  key={v.identifier}
                  className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
                >
                  {/* Main card */}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[11px] font-bold text-accent">
                            {i + 1}
                          </span>
                          <h2 className="text-base font-semibold text-text-primary truncate">
                            {v.enriched_title}
                          </h2>
                          {v.is_broadened && (
                            <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              broadened
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {v.org || "Unknown company"}
                          {v.location ? ` — ${v.location}` : ""}
                        </p>
                        {v.title !== v.enriched_title && (
                          <p className="mt-0.5 text-[11px] text-text-muted italic">
                            Original: {v.title}
                          </p>
                        )}
                      </div>

                      {/* Fit badge */}
                      <span
                        className={`
                          shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold
                          ${
                            v.fit_score >= 0.7
                              ? "bg-green-100 text-green-700"
                              : v.fit_score >= 0.4
                                ? "bg-amber-100 text-amber-700"
                                : "bg-red-100 text-red-700"
                          }
                        `}
                      >
                        {Math.round(v.fit_score * 100)}% fit
                      </span>
                    </div>

                    {/* Skills */}
                    <div className="mt-3 flex flex-wrap gap-1">
                      {v.matched_skills.slice(0, 8).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700"
                        >
                          {s}
                        </span>
                      ))}
                      {(v.added_matched_skills ?? []).slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                        >
                          {s}
                        </span>
                      ))}
                      {v.gap_skills.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-600"
                        >
                          {s}
                        </span>
                      ))}
                      {v.matched_skills.length + (v.added_matched_skills ?? []).length + v.gap_skills.length > 16 && (
                        <span className="px-1 text-[11px] text-text-muted">
                          +{v.matched_skills.length + (v.added_matched_skills ?? []).length + v.gap_skills.length - 16} more
                        </span>
                      )}
                    </div>

                    {/* Gap nudge */}
                    {v.gap_skills.length > 0 && v.fit_score >= 0.3 && (
                      <p className="mt-2 text-xs text-amber-600">
                        Close match — learn{" "}
                        <strong>{v.gap_skills.slice(0, 2).join(", ")}</strong>
                        {v.gap_skills.length > 2 && ` +${v.gap_skills.length - 2} more`} to
                        fully qualify
                      </p>
                    )}

                    {/* Deterministic reason */}
                    <p className="mt-2 text-xs text-text-muted">{v.fit_reason}</p>

                    {/* AI explanation (lazy) */}
                    {expl?.text && (
                      <div className="mt-2 rounded-lg bg-accent-light/50 px-3 py-2 text-xs text-text-secondary">
                        {expl.ai && (
                          <span className="mr-1 font-semibold text-accent">AI:</span>
                        )}
                        {expl.text}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <a
                        href={v.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
                      >
                        Apply
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleSave(v.identifier)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isSaved
                            ? "border-accent bg-accent-light text-accent"
                            : "border-border text-text-secondary hover:bg-surface-secondary"
                        }`}
                      >
                        {isSaved ? "Saved" : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExplain(v.identifier)}
                        disabled={!!expl?.text}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-secondary disabled:opacity-40"
                      >
                        {expl?.loading ? "Loading..." : expl?.text ? "Explained" : "Why this fits?"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChatOpen(isChatOpen ? null : v.identifier)
                        }
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-secondary"
                      >
                        {isChatOpen ? "Close chat" : "Ask AI"}
                      </button>
                    </div>
                  </div>

                  {/* Chat panel */}
                  {isChatOpen && (
                    <div className="border-t border-border bg-surface-secondary p-4">
                      {msgs.length === 0 && (
                        <p className="mb-2 text-xs text-text-muted">
                          Ask anything — e.g. "How should I tailor my CV?" or
                          "What would a typical day look like?"
                        </p>
                      )}
                      {msgs.map((m, mi) => (
                        <div
                          key={mi}
                          className={`mb-2 rounded-lg px-3 py-2 text-xs ${
                            m.role === "user"
                              ? "ml-8 bg-accent text-white"
                              : "mr-8 bg-surface text-text-secondary border border-border"
                          }`}
                          dangerouslySetInnerHTML={
                            m.role === "ai"
                              ? {
                                  __html: m.text
                                    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                                    .replace(/\*(.*?)\*/g, "<em>$1</em>")
                                    .replace(/\n/g, "<br/>"),
                                }
                              : undefined
                          }
                        >
                          {m.role === "user" ? m.text : undefined}
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !chatLoading)
                              handleFollowup(v.identifier);
                          }}
                          placeholder="Type your question..."
                          className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-accent-ring"
                        />
                        <button
                          type="button"
                          disabled={chatLoading || !chatInput.trim()}
                          onClick={() => handleFollowup(v.identifier)}
                          className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
                        >
                          {chatLoading ? "..." : "Send"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && items.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-text-secondary">
              No vacancies found. Try enabling "Broaden search".
            </p>
          </div>
        )}

        {/* Load more */}
        {hasMore && !loading && (
          <div className="mt-6 text-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => fetchPage(items.length, LOAD_MORE_SIZE, true)}
              className="rounded-xl border border-border bg-surface px-6 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary disabled:opacity-40"
            >
              {loadingMore ? "Loading..." : `Load more (${total - items.length} remaining)`}
            </button>
          </div>
        )}

        {/* Bottom nav */}
        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/skills")}
            className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2"
          >
            &larr; Skill gap
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2"
          >
            Start over
          </button>
        </div>
      </main>
    </div>
  );
}
