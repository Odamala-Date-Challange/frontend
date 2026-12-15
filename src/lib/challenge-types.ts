export interface ChallengeType {
  id: number;
  name: string;
  serialCode: string;
  createdAt: string;
}

const CHALLENGE_TYPES_KEY = "challange_types";

export function getChallengeTypes(): ChallengeType[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CHALLENGE_TYPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => ({
          ...item,
          serialCode: item.serialCode ?? item.description ?? "",
        }))
      : [];
  } catch {
    return [];
  }
}

export function addChallengeType(entry: {
  name: string;
  serialCode: string;
}): ChallengeType {
  const existing = getChallengeTypes();
  const nextId =
    existing.length > 0 ? Math.max(...existing.map((c) => c.id)) + 1 : 1;
  const created: ChallengeType = {
    id: nextId,
    name: entry.name,
    serialCode: entry.serialCode,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      CHALLENGE_TYPES_KEY,
      JSON.stringify([created, ...existing])
    );
  }
  return created;
}

export function removeChallengeType(id: number): ChallengeType[] {
  const updated = getChallengeTypes().filter((c) => c.id !== id);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CHALLENGE_TYPES_KEY, JSON.stringify(updated));
  }
  return updated;
}
