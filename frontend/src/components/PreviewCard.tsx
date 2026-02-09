import type { Skill } from "../data/skills";
import type { Role } from "../data/roles";

interface PreviewCardProps {
  role: Role | null;
  skills: Skill[];
}

export function PreviewCard({ role, skills }: PreviewCardProps) {
  const isEmpty = !role && skills.length === 0;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-text-muted">
        Preview
      </h3>

      {isEmpty ? (
        <p className="text-sm text-text-muted italic">
          Select a role and skills to see your profile preview.
        </p>
      ) : (
        <div className="space-y-4">
          {/* Role */}
          <div>
            <p className="text-xs font-medium text-text-secondary">Role</p>
            {role ? (
              <p className="mt-0.5 text-base font-semibold text-text-primary">
                {role.name}
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-text-muted italic">
                Not selected
              </p>
            )}
          </div>

          {/* Skills */}
          <div>
            <p className="text-xs font-medium text-text-secondary">
              Skills{" "}
              <span className="font-normal text-text-muted">
                ({skills.length})
              </span>
            </p>
            {skills.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="
                      inline-block rounded-lg bg-chip-bg px-2.5 py-1
                      text-xs font-medium text-chip-text
                    "
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-0.5 text-sm text-text-muted italic">
                None selected
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
