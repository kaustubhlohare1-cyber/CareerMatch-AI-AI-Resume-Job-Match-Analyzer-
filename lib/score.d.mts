export const weights: Record<"skills" | "experience" | "keywords" | "domain" | "qualifications", number>;
export function compatibilityScore(scores: Record<keyof typeof weights, number | null>): number;
