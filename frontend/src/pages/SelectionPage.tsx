import { useNavigate } from "react-router-dom";
import { SkillCombobox } from "../components/SkillCombobox";
import { RoleCombobox } from "../components/RoleCombobox";
import { PreviewCard } from "../components/PreviewCard";
import { useLocalStorage } from "../hooks/useLocalStorage";
import type { Skill } from "../data/skills";
import type { Role } from "../data/roles";
import { COMPANY_TYPES } from "../data/companyTypes";
import type { CompanyPreference } from "../data/companyTypes";

const MIN_SKILLS = 3;

const EMPTY_COMPANY_PREF: CompanyPreference = { typeId: "", clarification: "" };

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
  const [experience, setExperience] = useLocalStorage<string>(
    "sm_experience",
    "",
  );
  const [companyPref, setCompanyPref] = useLocalStorage<CompanyPreference>(
    "sm_company_pref",
    EMPTY_COMPANY_PREF,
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

                {/* Experience */}
                <div>
                  <label
                    htmlFor="experience"
                    className="mb-1.5 block text-sm font-medium text-text-primary"
                  >
                    Relevant experience{" "}
                    <span className="font-normal text-text-muted">(optional)</span>
                  </label>
                  <textarea
                    id="experience"
                    rows={3}
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="e.g. 2 years as a junior data analyst at a fintech startup, built dashboards in Python..."
                    className="
                      w-full rounded-xl border border-border bg-surface px-4 py-2.5
                      text-sm text-text-primary placeholder:text-text-muted
                      transition-colors
                      focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-accent-ring
                    "
                  />
                </div>

                {/* Company preference */}
                <div>
                  <p className="mb-1.5 text-sm font-medium text-text-primary">
                    Preferred company type{" "}
                    <span className="font-normal text-text-muted">(optional)</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {COMPANY_TYPES.map((ct) => {
                      const active = companyPref.typeId === ct.id;
                      return (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() =>
                            setCompanyPref((prev) => ({
                              typeId: active ? "" : ct.id,
                              clarification: active ? "" : prev.clarification,
                            }))
                          }
                          className={`
                            rounded-lg px-3 py-1.5 text-xs font-medium transition-colors
                            ${
                              active
                                ? "bg-accent text-white"
                                : "bg-chip-bg text-chip-text hover:bg-accent-light"
                            }
                          `}
                        >
                          {ct.label}
                        </button>
                      );
                    })}
                  </div>
                  {companyPref.typeId === "other" && (
                    <input
                      type="text"
                      value={companyPref.clarification}
                      onChange={(e) =>
                        setCompanyPref((prev) => ({
                          ...prev,
                          clarification: e.target.value,
                        }))
                      }
                      placeholder="Please specify..."
                      className="
                        mt-2 w-full rounded-xl border border-border bg-surface px-4 py-2
                        text-sm text-text-primary placeholder:text-text-muted
                        transition-colors
                        focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-accent-ring
                      "
                    />
                  )}
                </div>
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
