import { useNavigate } from "react-router-dom";
import { SkillCombobox } from "../components/SkillCombobox";
import { RoleCombobox } from "../components/RoleCombobox";
import { PreviewCard } from "../components/PreviewCard";
import { useLocalStorage } from "../hooks/useLocalStorage";
import type { Skill } from "../data/skills";
import type { Role } from "../data/roles";

const MIN_SKILLS = 3;

export function SelectionPage() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useLocalStorage<Role | null>(
    "sm_role",
    null,
  );
  const [selectedSkills, setSelectedSkills] = useLocalStorage<Skill[]>(
    "sm_skills",
    [],
  );

  const isValid = selectedRole !== null && selectedSkills.length >= MIN_SKILLS;

  function handleNext() {
    if (!isValid) return;
    navigate("/review");
  }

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
            Step 1 — Profile
          </span>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Build your profile
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Tell us what role you're looking for and the skills you bring to the
            table. We'll match you with the best opportunities.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Form */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="space-y-6">
                <RoleCombobox
                  selected={selectedRole}
                  onChange={setSelectedRole}
                />
                <SkillCombobox
                  selected={selectedSkills}
                  onChange={setSelectedSkills}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between">
              <p className="text-xs text-text-muted">
                {isValid ? (
                  <span className="text-green-600">
                    ✓ Ready to continue
                  </span>
                ) : (
                  <>
                    {!selectedRole && "Select a role"}
                    {!selectedRole && selectedSkills.length < MIN_SKILLS && " · "}
                    {selectedSkills.length < MIN_SKILLS &&
                      `${MIN_SKILLS - selectedSkills.length} more skill${MIN_SKILLS - selectedSkills.length > 1 ? "s" : ""} needed`}
                  </>
                )}
              </p>
              <button
                type="button"
                disabled={!isValid}
                onClick={handleNext}
                className="
                  rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white
                  shadow-sm transition-all duration-150
                  hover:bg-accent-hover hover:shadow-md
                  focus:outline-none focus:ring-2 focus:ring-accent-ring focus:ring-offset-2
                  disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none
                  disabled:hover:bg-accent
                "
              >
                Next →
              </button>
            </div>
          </div>

          {/* Preview sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-8">
              <PreviewCard role={selectedRole} skills={selectedSkills} />
            </div>
          </aside>
        </div>

        {/* Mobile preview (below form) */}
        <div className="mt-8 lg:hidden">
          <PreviewCard role={selectedRole} skills={selectedSkills} />
        </div>
      </main>
    </div>
  );
}
