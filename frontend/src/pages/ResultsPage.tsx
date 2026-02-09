import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import type { MatchResult } from "../services/api";
import { matchVacancies } from "../services/api";
import type { Role } from "../data/roles";
import type { Skill } from "../data/skills";

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function ResultsPage() {
  const navigate = useNavigate();
  const role = read<Role>("sm_role");
  const skills = read<Skill[]>("sm_skills") ?? [];

  const [results, setResults] = useState<MatchResult[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!role || skills.length < 3) return;
    setLoading(true);
    matchVacancies(
      role.name,
      skills.map((s) => s.name),
    )
      .then((r) => {
        setResults(r);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  if (!role || skills.length < 3) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-secondary p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-text-primary">
            No profile data
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Please complete your profile first.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            Go back
          </Link>
        </div>
      </div>
    );
  }

  function toggle(title: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  function handleAnalyze() {
    localStorage.setItem("sm_selected_titles", JSON.stringify([...selected]));
    navigate("/skills");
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
          <span className="text-xs font-medium text-text-muted">Step 3 — Results</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Matching vacancies
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            We found these roles matching <strong>{role.name}</strong>. Select the ones that interest you.
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
            <p className="mt-4 text-sm text-text-secondary">
              Searching vacancies with JobBERT-v3...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-error/30 bg-red-50 p-6 text-sm text-error">
            {error}
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-text-secondary">No matching vacancies found. Try broadening your skills or adjusting your target role.</p>
            <Link to="/" className="mt-4 inline-block text-sm font-medium text-accent hover:underline">
              Edit profile
            </Link>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <div className="space-y-3">
              {results.map((r) => {
                const checked = selected.has(r.title);
                return (
                  <button
                    key={r.title}
                    type="button"
                    onClick={() => toggle(r.title)}
                    className={`
                      w-full rounded-2xl border p-5 text-left transition-all duration-150
                      ${checked
                        ? "border-accent bg-accent-light shadow-sm"
                        : "border-border bg-surface hover:border-accent/40 hover:shadow-sm"
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold text-text-primary">
                          {r.title}
                        </p>
                        <p className="mt-1 text-xs text-text-secondary">
                          {r.count} vacanc{r.count === 1 ? "y" : "ies"} &middot;{" "}
                          {Math.round(r.title_similarity * 100)}% title match &middot;{" "}
                          {Math.round(r.avg_skill_overlap * 100)}% avg skill overlap
                        </p>
                        {r.sample_org && (
                          <p className="mt-0.5 text-xs text-text-muted">
                            e.g. {r.sample_org}{r.sample_location ? ` — ${r.sample_location}` : ""}
                          </p>
                        )}
                      </div>
                      <div
                        className={`
                          mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors
                          ${checked ? "border-accent bg-accent" : "border-border"}
                        `}
                      >
                        {checked && (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 6l3 3 5-5" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate("/review")}
                className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2"
              >
                &larr; Back
              </button>
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={handleAnalyze}
                className="rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-accent-hover hover:shadow-md focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:bg-accent"
              >
                Analyze skill gap ({selected.size})
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
