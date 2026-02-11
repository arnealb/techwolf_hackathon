#!/usr/bin/env python3
"""
SkillMatch API — FastAPI backend for vacancy matching using JobBERT-v3.

Start with:  uvicorn main:app --reload --port 8000
"""

import os
import pickle
import re
from collections import Counter
from pathlib import Path

import numpy as np
import torch
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from sentence_transformers.util import batch_to_device

load_dotenv(Path(__file__).parent / ".env")

app = FastAPI(title="SkillMatch API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------- globals filled at startup ---------------
model: SentenceTransformer | None = None
vacancies: list[dict] = []
title_to_indices: dict[str, list[int]] = {}
unique_titles: list[str] = []
title_embeddings: np.ndarray | None = None  # (N, 1024) L2-normalized
title_to_emb_idx: dict[str, int] = {}  # title -> index into title_embeddings


# --------------- helpers ---------------

def encode_single(text: str) -> np.ndarray:
    """Encode one text with JobBERT-v3 and return L2-normalized vector."""
    features = model.tokenize([text])
    features = batch_to_device(features, model.device)
    features["text_keys"] = ["anchor"]
    with torch.no_grad():
        out = model.forward(features)
    vec = out["sentence_embedding"].cpu().numpy()[0]
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec


_TECH_SUFFIX = re.compile(r"\.(js|ts|py|rb|go|rs|net|io)$", re.IGNORECASE)


def _normalize(s: str) -> str:
    s = s.lower().strip()
    s = _TECH_SUFFIX.sub("", s)
    return s


def skill_matches(user_skill: str, vacancy_skill: str) -> bool:
    """Return True when user_skill semantically covers vacancy_skill."""
    us = _normalize(user_skill)
    vs = _normalize(vacancy_skill)
    if us == vs:
        return True
    if re.search(r"\b" + re.escape(us) + r"\b", vs):
        return True
    if re.search(r"\b" + re.escape(vs) + r"\b", us):
        return True
    return False


# --------------- request / response models ---------------

class MatchRequest(BaseModel):
    title: str
    skills: list[str]
    title_threshold: float = 0.55
    skill_threshold: float = 0.3


class MissingSkillsRequest(BaseModel):
    selected_titles: list[str]
    user_skills: list[str]
    skill_threshold: float = 0.3


class AdviceRequest(BaseModel):
    skill: str
    job_title: str
    selected_titles: list[str]
    experience: str = ""
    company_preference: str = ""


class VacancyRecsRequest(BaseModel):
    user_skills: list[str]
    selected_titles: list[str]
    added_skills: list[str] = []
    experience: str = ""
    company_preference: str = ""
    broaden: bool = False
    offset: int = 0
    limit: int = 10


class VacancyExplainRequest(BaseModel):
    identifier: str
    user_skills: list[str]
    job_title: str
    experience: str = ""
    company_preference: str = ""


class VacancyFollowupRequest(BaseModel):
    identifier: str
    question: str
    user_skills: list[str]
    job_title: str
    experience: str = ""
    company_preference: str = ""


# --------------- vacancy helpers ---------------

def _score_vacancy(vac: dict, user_lower: list[str], added_lower: list[str] | None = None):
    """Return (fit_score, matched_skills, added_matched_skills, gap_skills, reason)."""
    vac_skills = vac["skills"]
    if not vac_skills:
        return 0.0, [], [], [], "No skills listed"
    if added_lower is None:
        added_lower = []
    matched, added_matched, gaps = [], [], []
    for vs in vac_skills:
        if any(skill_matches(us, vs) for us in user_lower):
            matched.append(vs)
        elif added_lower and any(skill_matches(us, vs) for us in added_lower):
            added_matched.append(vs)
        else:
            gaps.append(vs)
    score = (len(matched) + len(added_matched)) / len(vac_skills)
    # Deterministic reason
    parts = [f"Matches {len(matched)} of {len(vac_skills)} required skills"]
    if matched:
        shown = ", ".join(matched[:4])
        extra = f" +{len(matched) - 4} more" if len(matched) > 4 else ""
        parts[0] += f": {shown}{extra}"
    if added_matched:
        parts.append(f"+{len(added_matched)} via added skills: {', '.join(added_matched[:3])}")
    if gaps:
        shown = ", ".join(gaps[:3])
        extra = f" +{len(gaps) - 3} more" if len(gaps) > 3 else ""
        parts.append(f"Gaps: {shown}{extra}")
    return score, matched, added_matched, gaps, ". ".join(parts)


def _broaden_titles(selected: list[str], threshold: float = 0.55) -> list[str]:
    """Find titles semantically close to the selected ones using pre-computed embeddings."""
    idxs = [title_to_emb_idx[t] for t in selected if t in title_to_emb_idx]
    if not idxs:
        return []
    sel_embs = title_embeddings[idxs]            # (K, 1024)
    sims = title_embeddings @ sel_embs.T          # (N, K)
    max_sim = sims.max(axis=1)                    # (N,)
    selected_set = set(selected)
    return [
        unique_titles[i]
        for i in np.where(max_sim >= threshold)[0]
        if unique_titles[i] not in selected_set
    ]


def _find_vacancy(identifier: str) -> dict | None:
    for v in vacancies:
        if v["identifier"] == identifier:
            return v
    return None


def _apply_url(vac: dict) -> str:
    """Construct a best-effort search URL for the vacancy."""
    q = f"{vac.get('title', '')} {vac.get('org', '')} apply"
    return f"https://www.google.com/search?q={q.replace(' ', '+')}"


# --------------- startup ---------------

@app.on_event("startup")
async def startup():
    global model, vacancies, title_to_indices, unique_titles, title_embeddings, title_to_emb_idx

    pkl = Path(__file__).parent / "preprocessed_data.pkl"
    if not pkl.exists():
        print("ERROR: preprocessed_data.pkl not found. Run  python preprocess.py  first.")
        return

    print("Loading preprocessed data...")
    with open(pkl, "rb") as f:
        data = pickle.load(f)

    vacancies = data["vacancies"]
    title_to_indices = data["title_to_indices"]
    unique_titles = data["unique_titles"]
    title_embeddings = data["title_embeddings"]

    title_to_emb_idx = {t: i for i, t in enumerate(unique_titles)}

    print(f"Loaded {len(vacancies):,} vacancies, {len(unique_titles):,} unique titles")

    print("Loading JobBERT-v3 model...")
    model = SentenceTransformer("TechWolf/JobBERT-v3")
    print("Ready!")


# --------------- endpoints ---------------

@app.post("/api/match")
async def match_vacancies(req: MatchRequest):
    if model is None or title_embeddings is None:
        raise HTTPException(503, "Server still loading – try again in a moment")

    # 1. Encode user title and compute cosine similarities
    query_vec = encode_single(req.title)
    sims = title_embeddings @ query_vec  # cosine sim (embeddings are L2-normed)

    # 2. Filter titles above threshold
    mask = sims >= req.title_threshold
    matching_idxs = np.where(mask)[0]

    if len(matching_idxs) == 0:
        return {"results": []}

    user_skills_lower = [s.lower() for s in req.skills]

    results: dict[str, dict] = {}

    for tidx in matching_idxs:
        title = unique_titles[tidx]
        title_sim = float(sims[tidx])

        for vidx in title_to_indices[title]:
            vac = vacancies[vidx]
            vac_skills = vac["skills"]
            if not vac_skills:
                continue

            matched = sum(
                1 for vs in vac_skills if any(skill_matches(us, vs) for us in user_skills_lower)
            )
            overlap = matched / len(vac_skills)

            if overlap >= req.skill_threshold:
                if title not in results:
                    results[title] = {
                        "title": title,
                        "count": 0,
                        "title_similarity": title_sim,
                        "total_overlap": 0.0,
                        "sample_org": vac["org"],
                        "sample_location": vac["location"],
                    }
                results[title]["count"] += 1
                results[title]["total_overlap"] += overlap

    formatted = []
    for d in results.values():
        formatted.append(
            {
                "title": d["title"],
                "count": d["count"],
                "title_similarity": round(d["title_similarity"], 3),
                "avg_skill_overlap": round(d["total_overlap"] / d["count"], 3),
                "sample_org": d["sample_org"],
                "sample_location": d["sample_location"],
            }
        )

    formatted.sort(key=lambda x: (-x["count"], -x["title_similarity"]))
    return {"results": formatted[:20]}


@app.post("/api/missing-skills")
async def missing_skills(req: MissingSkillsRequest):
    if not vacancies:
        raise HTTPException(503, "Server still loading")

    selected_set = set(req.selected_titles)
    user_lower = [s.lower() for s in req.user_skills]

    missing_counter: Counter = Counter()
    total_vacs = 0

    for title in selected_set:
        for vidx in title_to_indices.get(title, []):
            vac = vacancies[vidx]
            vac_skills = vac["skills"]
            if not vac_skills:
                continue

            # Re-check skill threshold
            matched = sum(
                1 for vs in vac_skills if any(skill_matches(us, vs) for us in user_lower)
            )
            overlap = matched / len(vac_skills)
            if overlap < req.skill_threshold:
                continue

            total_vacs += 1
            for vs in vac_skills:
                if not any(skill_matches(us, vs) for us in user_lower):
                    missing_counter[vs] += 1

    sorted_missing = missing_counter.most_common()
    return {
        "missing_skills": [{"skill": s, "count": c} for s, c in sorted_missing],
        "total_vacancies": total_vacs,
    }


@app.post("/api/advice")
async def get_advice(req: AdviceRequest):
    # Gather sample descriptions for context
    descriptions = []
    for title in req.selected_titles:
        for vidx in title_to_indices.get(title, [])[:5]:
            desc = vacancies[vidx].get("description", "")
            if desc:
                descriptions.append(desc[:600])
            if len(descriptions) >= 3:
                break
        if len(descriptions) >= 3:
            break

    context_block = "\n---\n".join(descriptions) if descriptions else "No descriptions available."

    # Build optional context snippets
    experience_block = ""
    if req.experience:
        experience_block = (
            f"\nThe user describes their background as:\n\"{req.experience}\"\n"
        )

    company_block = ""
    if req.company_preference:
        company_block = (
            f"\nThey prefer to work at: {req.company_preference}.\n"
        )

    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return {
            "advice": (
                f"**How to learn: {req.skill}**\n\n"
                f"Since you're targeting **{req.job_title}** roles, focus on learning "
                f"*{req.skill}* in that specific context.\n\n"
                f"1. Search for online courses that combine {req.skill} with {req.job_title} workflows.\n"
                f"2. Build a portfolio project that demonstrates {req.skill} in a real-world {req.job_title} scenario.\n"
                f"3. Contribute to open-source projects that use {req.skill}.\n\n"
                f"*Set ANTHROPIC_API_KEY in backend/.env for personalised AI-powered advice.*"
            )
        }

    import anthropic

    client = anthropic.Anthropic(api_key=api_key)
    prompt = (
        f'The user wants to learn the skill "{req.skill}" to pursue a career as '
        f'"{req.job_title}".\n'
        f"{experience_block}"
        f"{company_block}\n"
        f"Here are excerpts from real job postings that require this skill:\n\n"
        f"{context_block}\n\n"
        f'Give concise, actionable advice on how to learn "{req.skill}" specifically '
        f"in the context of {req.job_title} roles. Include:\n"
        f"1. A recommended learning path (mention specific courses or resources if possible)\n"
        f"2. A practical project idea\n"
        f"3. How this skill connects to the day-to-day work\n"
    )
    if req.experience:
        prompt += "4. How their existing experience can accelerate learning this skill\n"
    if req.company_preference:
        prompt += f"5. How this skill is typically applied at a {req.company_preference}\n"
    prompt += "\nKeep it to 3-4 short paragraphs. Use markdown formatting."

    response = client.messages.create(
        model="claude-sonnet-4-5-20250929",
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}],
    )
    return {"advice": response.content[0].text}


# --------------- vacancy finder endpoints ---------------

@app.post("/api/vacancy-recommendations")
async def vacancy_recommendations(req: VacancyRecsRequest):
    if not vacancies:
        raise HTTPException(503, "Server still loading")

    user_lower = [s.lower() for s in req.user_skills]
    added_lower = [s.lower() for s in req.added_skills]

    search_titles = set(req.selected_titles)
    if req.broaden:
        search_titles.update(_broaden_titles(req.selected_titles))

    scored = []
    for title in search_titles:
        for vidx in title_to_indices.get(title, []):
            vac = vacancies[vidx]
            fit, matched, added_matched, gaps, reason = _score_vacancy(vac, user_lower, added_lower)
            if fit <= 0:
                continue
            scored.append({
                "identifier": vac["identifier"],
                "title": vac["title"],
                "enriched_title": vac["enriched_title"],
                "org": vac["org"],
                "location": vac["location"],
                "description": vac["description"][:500],
                "skills_raw": vac["skills_raw"],
                "fit_score": round(fit, 3),
                "matched_skills": matched,
                "added_matched_skills": added_matched,
                "gap_skills": gaps,
                "fit_reason": reason,
                "apply_url": _apply_url(vac),
                "is_broadened": vac["enriched_title"] not in set(req.selected_titles),
            })

    scored.sort(key=lambda x: -x["fit_score"])
    total = len(scored)
    page = scored[req.offset : req.offset + req.limit]
    return {"vacancies": page, "total": total, "has_more": req.offset + req.limit < total}


@app.post("/api/vacancy-explain")
async def vacancy_explain(req: VacancyExplainRequest):
    """AI-generated 'why this fits' for a single vacancy. Falls back to deterministic."""
    vac = _find_vacancy(req.identifier)
    if not vac:
        raise HTTPException(404, "Vacancy not found")

    user_lower = [s.lower() for s in req.user_skills]
    _, matched, _, gaps, reason = _score_vacancy(vac, user_lower)

    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return {"explanation": reason, "ai": False}

    import anthropic
    client = anthropic.Anthropic(api_key=api_key)

    prompt = (
        f"You are a career advisor. A user is looking for \"{req.job_title}\" roles.\n"
    )
    if req.experience:
        prompt += f"Their background: \"{req.experience}\"\n"
    if req.company_preference:
        prompt += f"They prefer: {req.company_preference}\n"
    prompt += (
        f"\nHere is a vacancy:\nTitle: {vac['title']}\nCompany: {vac['org']}\n"
        f"Location: {vac['location']}\nDescription: {vac['description'][:800]}\n"
        f"Required skills: {vac['skills_raw']}\n\n"
        f"User's matching skills: {', '.join(matched)}\n"
        f"Skills the user is missing: {', '.join(gaps)}\n\n"
        f"Write 2-3 sentences explaining why this vacancy is a good fit and what gaps to close. Be specific."
    )

    resp = client.messages.create(
        model="claude-sonnet-4-5-20250929",
        max_tokens=300,
        messages=[{"role": "user", "content": prompt}],
    )
    return {"explanation": resp.content[0].text, "ai": True}


@app.post("/api/vacancy-followup")
async def vacancy_followup(req: VacancyFollowupRequest):
    """AI follow-up question about a specific vacancy (e.g. CV tailoring)."""
    vac = _find_vacancy(req.identifier)
    if not vac:
        raise HTTPException(404, "Vacancy not found")

    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        return {"answer": "Set ANTHROPIC_API_KEY in backend/.env to enable AI follow-ups.", "ai": False}

    import anthropic
    client = anthropic.Anthropic(api_key=api_key)

    user_lower = [s.lower() for s in req.user_skills]
    _, matched, _, gaps, _ = _score_vacancy(vac, user_lower)

    prompt = (
        f"You are a career advisor helping someone apply for jobs.\n\n"
        f"User's target role: {req.job_title}\n"
        f"User's skills: {', '.join(req.user_skills)}\n"
    )
    if req.experience:
        prompt += f"User's background: \"{req.experience}\"\n"
    prompt += (
        f"\nVacancy:\nTitle: {vac['title']}\nCompany: {vac['org']}\n"
        f"Location: {vac['location']}\nDescription: {vac['description'][:1000]}\n"
        f"Required skills: {vac['skills_raw']}\n\n"
        f"Matching skills: {', '.join(matched)}\n"
        f"Missing skills: {', '.join(gaps)}\n\n"
        f"The user asks: \"{req.question}\"\n\n"
        f"Give a concise, actionable answer. Use markdown."
    )

    resp = client.messages.create(
        model="claude-sonnet-4-5-20250929",
        max_tokens=600,
        messages=[{"role": "user", "content": prompt}],
    )
    return {"answer": resp.content[0].text, "ai": True}
