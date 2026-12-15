import { apiRequest } from "@/lib/api-client";

export interface ChallengeType {
  id: number;
  name: string;
  serialCode: string;
  createdAt: string;
}

const CHALLENGE_TYPES_KEY = "challange_types";
const CHALLENGE_TYPE_ID_MAP_KEY = "challange_legacy_challenge_type_id_map";

export async function getChallengeTypes(): Promise<ChallengeType[]> {
  const { challengeTypes } = await apiRequest<{ challengeTypes: ChallengeType[] }>("/api/challenge-types");
  if (typeof window === "undefined") return challengeTypes;
  try {
    const raw = window.localStorage.getItem(CHALLENGE_TYPES_KEY);
    const legacy = raw ? JSON.parse(raw) as Array<ChallengeType & { description?: string }> : [];
    if (!Array.isArray(legacy) || !legacy.length) return challengeTypes;
    const names = new Set(challengeTypes.map((item) => item.name.trim().toLowerCase()));
    const codes = new Set(challengeTypes.map((item) => item.serialCode.trim().toLowerCase()));
    const idMap = JSON.parse(window.localStorage.getItem(CHALLENGE_TYPE_ID_MAP_KEY) ?? "{}") as Record<string, number>;
    const imported = new Set<number>();
    const merged = [...challengeTypes];
    for (const item of legacy) {
      if (!item?.name) continue;
      const serialCode = item.serialCode ?? item.description ?? "";
      const existing = challengeTypes.find((candidate) => candidate.name.trim().toLowerCase() === item.name.trim().toLowerCase() || candidate.serialCode.trim().toLowerCase() === serialCode.trim().toLowerCase());
      if (existing) { idMap[String(item.id)] = existing.id; imported.add(item.id); continue; }
      try {
        const saved = await addChallengeType({ name: item.name, serialCode });
        merged.push(saved);
        names.add(saved.name.trim().toLowerCase());
        codes.add(saved.serialCode.trim().toLowerCase());
        idMap[String(item.id)] = saved.id;
        imported.add(item.id);
      } catch { /* Keep failed imports locally so they can be retried later. */ }
    }
    const remaining = legacy.filter((item) => !imported.has(item.id));
    if (remaining.length) window.localStorage.setItem(CHALLENGE_TYPES_KEY, JSON.stringify(remaining));
    else window.localStorage.removeItem(CHALLENGE_TYPES_KEY);
    window.localStorage.setItem(CHALLENGE_TYPE_ID_MAP_KEY, JSON.stringify(idMap));
    return merged;
  } catch {
    return challengeTypes;
  }
}

export async function addChallengeType(entry: { name: string; serialCode: string }): Promise<ChallengeType> {
  const result = await apiRequest<{ challengeType: ChallengeType }>("/api/challenge-types", { method: "POST", body: JSON.stringify(entry) });
  return result.challengeType;
}

export async function removeChallengeType(id: number): Promise<ChallengeType[]> {
  await apiRequest<{ deleted: number }>(`/api/challenge-types/${id}`, { method: "DELETE" });
  return getChallengeTypes();
}
