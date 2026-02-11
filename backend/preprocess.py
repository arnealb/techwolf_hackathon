#!/usr/bin/env python3
"""
Preprocess enriched_vacancies.json for the SkillMatch backend.
Extracts needed fields, computes JobBERT-v3 embeddings for unique job titles.

Usage:
    python preprocess.py                  # Process all records
    python preprocess.py --limit 100000   # Process first 100K records (faster for demo)
"""

import argparse
import json
import pickle
import time
from pathlib import Path

import numpy as np
import torch
from sentence_transformers import SentenceTransformer
from sentence_transformers.util import batch_to_device
from tqdm import tqdm


def encode_batch(model, texts):
    """Encode a batch of texts using JobBERT-v3's custom forward pass."""
    features = model.tokenize(texts)
    features = batch_to_device(features, model.device)
    features["text_keys"] = ["anchor"]
    with torch.no_grad():
        out = model.forward(features)
    return out["sentence_embedding"].cpu().numpy()


def encode_all(model, texts, batch_size=64):
    """Encode a list of texts with batching and progress bar."""
    embeddings = []
    for i in tqdm(range(0, len(texts), batch_size), desc="Encoding titles"):
        batch = texts[i : i + batch_size]
        embeddings.append(encode_batch(model, batch))
    return np.concatenate(embeddings, axis=0)


def main():
    parser = argparse.ArgumentParser(description="Preprocess vacancy data")
    parser.add_argument("--limit", type=int, default=0, help="Max records to process (0 = all)")
    args = parser.parse_args()

    data_path = Path(__file__).parent.parent / "enriched_vacancies.json"
    output_path = Path(__file__).parent / "preprocessed_data.pkl"

    if output_path.exists():
        print(f"Preprocessed data already exists at {output_path}")
        print("Delete it to re-run preprocessing.")
        return

    if not data_path.exists():
        print(f"Data file not found: {data_path}")
        return

    # --- Phase 1: Load and parse vacancies ---
    print("Phase 1: Loading and parsing vacancies...")
    vacancies = []
    title_to_indices = {}
    start = time.time()

    with open(data_path, "r", encoding="utf-8") as f:
        for i, line in enumerate(f):
            if args.limit and i >= args.limit:
                break
            if i % 100_000 == 0 and i > 0:
                print(f"  {i:,} records parsed ({time.time() - start:.1f}s)")

            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue

            title = (rec.get("enriched_job_title") or "").strip()
            skills_raw = rec.get("enriched_skills") or ""
            skills = [s.strip().lower() for s in skills_raw.split(",") if s.strip()]

            vacancy = {
                "title": rec.get("title", ""),
                "enriched_title": title,
                "skills": skills,
                "skills_raw": skills_raw,
                "org": rec.get("hiringorganization_name", ""),
                "location": f"{rec.get('address_addresslocality', '')}, {rec.get('country', '')}",
                "description": (rec.get("description") or "")[:1500],
                "identifier": rec.get("identifier", ""),
            }
            vacancies.append(vacancy)

            if title:
                if title not in title_to_indices:
                    title_to_indices[title] = []
                title_to_indices[title].append(len(vacancies) - 1)

    elapsed = time.time() - start
    print(f"Loaded {len(vacancies):,} vacancies in {elapsed:.1f}s")
    print(f"Found {len(title_to_indices):,} unique enriched job titles")

    # --- Phase 2: Compute JobBERT-v3 embeddings ---
    print("\nPhase 2: Loading JobBERT-v3 model...")
    model = SentenceTransformer("TechWolf/JobBERT-v3")

    unique_titles = list(title_to_indices.keys())
    print(f"Computing embeddings for {len(unique_titles):,} unique titles...")
    start = time.time()

    title_embeddings = encode_all(model, unique_titles, batch_size=64)
    # Normalize for fast cosine similarity via dot product
    norms = np.linalg.norm(title_embeddings, axis=1, keepdims=True)
    norms[norms == 0] = 1
    title_embeddings = title_embeddings / norms

    elapsed = time.time() - start
    print(f"Computed {len(unique_titles):,} embeddings in {elapsed:.1f}s")

    # --- Phase 3: Save ---
    print(f"\nSaving to {output_path}...")
    data = {
        "vacancies": vacancies,
        "title_to_indices": title_to_indices,
        "unique_titles": unique_titles,
        "title_embeddings": title_embeddings,  # (N, 1024), L2-normalized
    }

    with open(output_path, "wb") as f:
        pickle.dump(data, f, protocol=pickle.HIGHEST_PROTOCOL)

    size_mb = output_path.stat().st_size / 1024 / 1024
    print(f"Done! Saved {size_mb:.1f} MB")


if __name__ == "__main__":
    main()
