export type LoginType = "personal" | "mahall" | "student";

export interface UserSession {
  username: string;
  loginType: LoginType;
  studentId?: number;
  challengeTypeId?: number;
  accessToken?: string;
  isAdmin?: boolean;
  signedInAt: string;
}

const SESSION_KEY = "challange_user_session";

export function saveSession(session: UserSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): UserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (
      typeof parsed.username === "string" &&
      (parsed.loginType === "personal" ||
        parsed.loginType === "mahall" ||
        (parsed.loginType === "student" && Number.isInteger(parsed.studentId)))
    ) {
      return {
        username: parsed.username,
        loginType: parsed.loginType,
        ...(parsed.loginType === "student" && typeof parsed.studentId === "number"
          ? { studentId: parsed.studentId }
          : {}),
        ...(Number.isInteger(parsed.challengeTypeId)
          ? { challengeTypeId: parsed.challengeTypeId }
          : {}),
        ...(typeof parsed.accessToken === "string" ? { accessToken: parsed.accessToken } : {}),
        ...(typeof parsed.isAdmin === "boolean" ? { isAdmin: parsed.isAdmin } : {}),
        signedInAt:
          typeof parsed.signedInAt === "string"
            ? parsed.signedInAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}
