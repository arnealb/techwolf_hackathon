import { useNavigate, Link } from "react-router-dom";
import type { Skill } from "../data/skills";
import type { Role } from "../data/roles";
import { COMPANY_TYPES } from "../data/companyTypes";
import type { CompanyPreference } from "../data/companyTypes";
/* eslint-disable react-refresh/only-export-components */

function readFromStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function ReviewPage() {
  const navigate = useNavigate();
  const role = readFromStorage<Role>("sm_role");
  const skills = readFromStorage<Skill[]>("sm_skills") ?? [];
  const experience = readFromStorage<string>("sm_experience") ?? "";
  const companyPref = readFromStorage<CompanyPreference>("sm_company_pref");
  const companyLabel = companyPref?.typeId
    ? COMPANY_TYPES.find((c) => c.id === companyPref.typeId)?.label ?? companyPref.typeId
    : null;

  if (!role || skills.length < 3) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-secondary p-4">
        <div className="text-center">
          <h1 className="text-xl font-bold text-text-primary">
            No profile data found
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Please complete Step 1 first.
          </p>
          <Link
            to="/"
            className="
              mt-4 inline-block rounded-xl bg-accent px-6 py-2.5
              text-sm font-semibold text-white
              transition-colors hover:bg-accent-hover
            "
          >
            Go back
          </Link>
        </div>
      </div>
    );
  }

  // Group skills by category
  const grouped = skills.reduce<Record<string, Skill[]>>((acc, skill) => {
    const cat = skill.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(skill);
    return acc;
  }, {});

  return (
    <div className="min-h-dvh bg-surface-secondary">
      {/* Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="text-lg font-semibold text-text-primary">
              SkillMatch
            </span>
          </div>
          <span className="text-xs font-medium text-text-muted">
            Step 2 — Review
          </span>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Review your profile
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Here's a summary of your selections. Edit anything by going back.
          </p>
        </div>

        {/* Role card */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Target Role
            </p>
            <p className="mt-1 text-xl font-bold text-text-primary">
              {role.name}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Skills ({skills.length})
            </p>

            <div className="mt-4 space-y-4">
              {Object.entries(grouped).map(([category, catSkills]) => (
                <div key={category}>
                  <p className="mb-1.5 text-xs font-medium text-text-secondary">
                    {category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {catSkills.map((skill) => (
                      <span
                        key={skill.id}
                        className="
                          inline-block rounded-lg bg-chip-bg px-3 py-1.5
                          text-xs font-medium text-chip-text
                        "
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {experience && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Experience
              </p>
              <p className="mt-1 whitespace-pre-line text-sm text-text-secondary">
                {experience}
              </p>
            </div>
          )}

          {companyLabel && (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Preferred company type
              </p>
              <p className="mt-1 text-sm text-text-secondary">
                {companyLabel}
                {companyPref?.clarification ? ` — ${companyPref.clarification}` : ""}
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="
              rounded-xl border border-border bg-surface px-5 py-2.5
              text-sm font-medium text-text-secondary
              transition-colors hover:bg-surface-secondary hover:text-text-primary
              focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2
            "
          >
            ← Edit
          </button>

          <button
            type="button"
            onClick={() => navigate("/results")}
            className="
              rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white
              shadow-sm transition-all duration-150
              hover:bg-accent-hover hover:shadow-md
              focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2
            "
          >
            Find Vacancies &rarr;
          </button>
        </div>
      </main>
    </div>
  );
}
