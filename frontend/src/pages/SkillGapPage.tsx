import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMissingSkills, getAdvice } from "../services/api";
import type { MissingSkill } from "../services/api";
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

export function SkillGapPage() {
  const navigate = useNavigate();
  const role = read<Role>("sm_role");
  const skills = read<Skill[]>("sm_skills") ?? [];
  const selectedTitles = read<string[]>("sm_selected_titles") ?? [];
  const experience = read<string>("sm_experience") ?? "";
  const companyPref = read<CompanyPreference>("sm_company_pref");
  const companyLabel = companyPref?.typeId
    ? (COMPANY_TYPES.find((c) => c.id === companyPref.typeId)?.label ?? companyPref.typeId) +
      (companyPref.clarification ? ` (${companyPref.clarification})` : "")
    : "";

  const [missing, setMissing] = useState<MissingSkill[]>([]);
  const [totalVacancies, setTotalVacancies] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Added skills selection (persisted to localStorage)
  const [addedSkills, setAddedSkills] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("sm_added_skills");
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  function toggleAddedSkill(skill: string) {
    setAddedSkills((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      localStorage.setItem("sm_added_skills", JSON.stringify([...next]));
      return next;
    });
  }

  // advice state: skill -> { loading, text }
  const [adviceMap, setAdviceMap] = useState<
    Record<string, { loading: boolean; text: string | null }>
  >({});
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  useEffect(() => {
    if (!role || selectedTitles.length === 0) return;
    setLoading(true);
    getMissingSkills(
      selectedTitles,
      skills.map((s) => s.name),
    )
      .then((data) => {
        setMissing(data.missing_skills);
        setTotalVacancies(data.total_vacancies);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  if (!role || selectedTitles.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-secondary p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-text-primary">Missing data</h1>
          <p className="mt-2 text-sm text-text-secondary">
            Please select vacancies first.
          </p>
          <Link
            to="/results"
            className="mt-4 inline-block rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Go back
          </Link>
        </div>
      </div>
    );
  }

  function handleGetAdvice(skill: string) {
    if (expandedSkill === skill) {
      setExpandedSkill(null);
      return;
    }
    setExpandedSkill(skill);

    // Already fetched
    if (adviceMap[skill]?.text) return;

    setAdviceMap((prev) => ({ ...prev, [skill]: { loading: true, text: null } }));

    getAdvice(skill, role!.name, selectedTitles, experience, companyLabel)
      .then((text) => {
        setAdviceMap((prev) => ({
          ...prev,
          [skill]: { loading: false, text },
        }));
      })
      .catch(() => {
        setAdviceMap((prev) => ({
          ...prev,
          [skill]: { loading: false, text: "Failed to load advice. Please try again." },
        }));
      });
  }

  const maxCount = missing.length > 0 ? missing[0].count : 1;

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
          <span className="text-xs font-medium text-text-muted">Step 4 — Skill Gap</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Your skill gap
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Based on <strong>{totalVacancies}</strong> matching vacancies across{" "}
            <strong>{selectedTitles.length}</strong> selected role{selectedTitles.length > 1 ? "s" : ""}.
            Skills you're missing, sorted by how often they appear.
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
            <p className="mt-4 text-sm text-text-secondary">Analyzing skill gaps...</p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-error/30 bg-red-50 p-6 text-sm text-error">
            {error}
          </div>
        )}

        {!loading && !error && missing.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-lg font-semibold text-green-600">You have all the skills!</p>
            <p className="mt-1 text-sm text-text-secondary">
              No skill gaps found for the selected vacancies.
            </p>
          </div>
        )}

        {!loading && missing.length > 0 && (
          <div className="space-y-2">
            {missing.map((m, i) => {
              const pct = Math.round((m.count / totalVacancies) * 100);
              const barWidth = Math.round((m.count / maxCount) * 100);
              const isExpanded = expandedSkill === m.skill;
              const advice = adviceMap[m.skill];

              const isAdded = addedSkills.has(m.skill);

              return (
                <div key={m.skill} className="rounded-2xl border border-border bg-surface overflow-hidden">
                  {/* Top row: toggle + skill info + expand */}
                  <div className="flex items-center gap-2 p-4">
                    {/* Add/remove toggle - separate from the expand button */}
                    <button
                      type="button"
                      onClick={() => toggleAddedSkill(m.skill)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isAdded
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-500 hover:bg-blue-100 hover:text-blue-700"
                      }`}
                    >
                      {isAdded ? "✓ Added" : "+ Add"}
                    </button>

                    {/* Skill info — clickable to expand advice */}
                    <button
                      type="button"
                      onClick={() => handleGetAdvice(m.skill)}
                      className="min-w-0 flex-1 text-left transition-colors hover:opacity-80"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[10px] font-bold text-accent">
                          {i + 1}
                        </span>
                        <span className="text-sm font-semibold text-text-primary capitalize">
                          {m.skill}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-1.5 flex-1 rounded-full bg-surface-secondary">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-xs text-text-muted">
                          {pct}% of vacancies
                        </span>
                      </div>
                    </button>

                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`shrink-0 text-text-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
                    >
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border bg-surface-secondary px-4 py-4">
                      {advice?.loading && (
                        <div className="flex items-center gap-2 text-sm text-text-secondary">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                          Generating personalised advice...
                        </div>
                      )}
                      {advice?.text && (
                        <div
                          className="prose prose-sm max-w-none text-text-secondary"
                          dangerouslySetInnerHTML={{
                            __html: advice.text
                              .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                              .replace(/\*(.*?)\*/g, "<em>$1</em>")
                              .replace(/\n/g, "<br/>"),
                          }}
                        />
                      )}
                      {!advice && (
                        <p className="text-sm text-text-muted">
                          Click to load personalised learning advice...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {addedSkills.size > 0 && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
            <strong>{addedSkills.size}</strong> skill{addedSkills.size > 1 ? "s" : ""} added:{" "}
            {[...addedSkills].join(", ")}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/results")}
            className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2"
          >
            &larr; Back to results
          </button>
          <button
            type="button"
            onClick={() => navigate("/vacancies")}
            className="rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent-hover hover:shadow-md focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2"
          >
            Find vacancies &rarr;
          </button>
        </div>
      </main>
    </div>
  );
}
