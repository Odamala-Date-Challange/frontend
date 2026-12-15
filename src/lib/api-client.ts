const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
export const API_BASE = (configuredApiUrl || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "")).replace(/\/$/, "");

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE) throw new Error("Backend URL is not configured. Set NEXT_PUBLIC_API_URL for the frontend deployment.");
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new Error("Cannot reach the backend. Check the backend URL and CORS configuration.");
  }
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(payload.error || `Backend request failed (${response.status}).`);
  return payload as T;
}
