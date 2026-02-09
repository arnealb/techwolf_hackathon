const BASE = "/api";

export interface MatchResult {
  title: string;
  count: number;
  title_similarity: number;
  avg_skill_overlap: number;
  sample_org: string;
  sample_location: string;
}

export interface MissingSkill {
  skill: string;
  count: number;
}

export async function matchVacancies(
  title: string,
  skills: string[],
  titleThreshold = 0.55,
  skillThreshold = 0.3,
): Promise<MatchResult[]> {
  const res = await fetch(`${BASE}/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      skills,
      title_threshold: titleThreshold,
      skill_threshold: skillThreshold,
    }),
  });
  if (!res.ok) throw new Error(`Match failed: ${res.status}`);
  const data = await res.json();
  return data.results;
}

export async function getMissingSkills(
  selectedTitles: string[],
  userSkills: string[],
  skillThreshold = 0.3,
): Promise<{ missing_skills: MissingSkill[]; total_vacancies: number }> {
  const res = await fetch(`${BASE}/missing-skills`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      selected_titles: selectedTitles,
      user_skills: userSkills,
      skill_threshold: skillThreshold,
    }),
  });
  if (!res.ok) throw new Error(`Missing skills failed: ${res.status}`);
  return res.json();
}

export async function getAdvice(
  skill: string,
  jobTitle: string,
  selectedTitles: string[],
  experience = "",
  companyPreference = "",
): Promise<string> {
  const res = await fetch(`${BASE}/advice`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      skill,
      job_title: jobTitle,
      selected_titles: selectedTitles,
      experience,
      company_preference: companyPreference,
    }),
  });
  if (!res.ok) throw new Error(`Advice failed: ${res.status}`);
  const data = await res.json();
  return data.advice;
}
