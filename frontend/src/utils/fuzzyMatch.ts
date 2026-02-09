export interface ScoredItem<T> {
  item: T;
  score: number;
}

/**
 * Simple fuzzy matching: scores items by how well the query matches the target string.
 * - Exact match at start → highest score
 * - Word-boundary match → high score
 * - Contains match → medium score
 * - No match → -1
 */
export function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase();

  if (!q) return 0; // empty query matches everything with neutral score

  // Exact match
  if (t === q) return 100;

  // Starts with
  if (t.startsWith(q)) return 90;

  // Word boundary match (e.g., "react" matches "React Native")
  const words = t.split(/[\s/().]+/);
  for (const word of words) {
    if (word.startsWith(q)) return 80;
  }

  // Contains
  if (t.includes(q)) return 60;

  // Check if all characters of query appear in order (subsequence)
  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) qi++;
  }
  if (qi === q.length) return 40;

  return -1;
}

export function filterAndScore<T>(
  items: T[],
  query: string,
  getText: (item: T) => string,
): ScoredItem<T>[] {
  if (!query.trim()) {
    return items.map((item) => ({ item, score: 0 }));
  }

  return items
    .map((item) => ({
      item,
      score: fuzzyScore(query, getText(item)),
    }))
    .filter((scored) => scored.score >= 0)
    .sort((a, b) => b.score - a.score);
}
