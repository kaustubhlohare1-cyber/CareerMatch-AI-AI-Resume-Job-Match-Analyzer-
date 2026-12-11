export const weights = { skills: 40, experience: 25, keywords: 15, domain: 10, qualifications: 10 };

/** @param {Record<keyof typeof weights, number | null>} scores */
export function compatibilityScore(scores) {
  let total = 0;
  let divisor = 0;
  for (const [key, weight] of Object.entries(weights)) {
    const score = scores[key];
    if (score === null) continue;
    if (!Number.isFinite(score) || score < 0 || score > 100) throw new RangeError("Invalid score: " + key);
    total += score * weight;
    divisor += weight;
  }
  if (!divisor) throw new RangeError("No applicable categories");
  return Math.round(total / divisor);
}
