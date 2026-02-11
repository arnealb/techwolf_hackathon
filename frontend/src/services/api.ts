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

// --------------- vacancy finder ---------------

export interface VacancyRec {
  identifier: string;
  title: string;
  enriched_title: string;
  org: string;
  location: string;
  description: string;
  skills_raw: string;
  fit_score: number;
  matched_skills: string[];
  added_matched_skills: string[];
  gap_skills: string[];
  fit_reason: string;
  apply_url: string;
  is_broadened: boolean;
}

export interface VacancyRecsResponse {
  vacancies: VacancyRec[];
  total: number;
  has_more: boolean;
}

export async function getVacancyRecs(opts: {
  userSkills: string[];
  selectedTitles: string[];
  addedSkills?: string[];
  experience?: string;
  companyPreference?: string;
  broaden?: boolean;
  offset?: number;
  limit?: number;
}): Promise<VacancyRecsResponse> {
  const res = await fetch(`${BASE}/vacancy-recommendations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_skills: opts.userSkills,
      selected_titles: opts.selectedTitles,
      added_skills: opts.addedSkills ?? [],
      experience: opts.experience ?? "",
      company_preference: opts.companyPreference ?? "",
      broaden: opts.broaden ?? false,
      offset: opts.offset ?? 0,
      limit: opts.limit ?? 10,
    }),
  });
  if (!res.ok) throw new Error(`Vacancy recs failed: ${res.status}`);
  return res.json();
}

export async function getVacancyExplanation(
  identifier: string,
  userSkills: string[],
  jobTitle: string,
  experience = "",
  companyPreference = "",
): Promise<{ explanation: string; ai: boolean }> {
  const res = await fetch(`${BASE}/vacancy-explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier,
      user_skills: userSkills,
      job_title: jobTitle,
      experience,
      company_preference: companyPreference,
    }),
  });
  if (!res.ok) throw new Error(`Explain failed: ${res.status}`);
  return res.json();
}

export async function vacancyFollowup(
  identifier: string,
  question: string,
  userSkills: string[],
  jobTitle: string,
  experience = "",
  companyPreference = "",
): Promise<{ answer: string; ai: boolean }> {
  const res = await fetch(`${BASE}/vacancy-followup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier,
      question,
      user_skills: userSkills,
      job_title: jobTitle,
      experience,
      company_preference: companyPreference,
    }),
  });
  if (!res.ok) throw new Error(`Followup failed: ${res.status}`);
  return res.json();
}
