export interface ChallengeBooking {
  id: number;
  studentId: number;
  challengeTypeId: number;
  packCount: number;
  name?: string;
  houseName?: string;
  address?: string;
  mahall?: string;
  phoneNo?: string;
  whatsappNo?: string;
  paymentAmount?: number;
  paymentStatus?: "paid" | "partially_paid" | "pay_later";
  deliveryStatus?: "pending" | "delivered";
  cashbackClaimed?: boolean;
  createdAt: string;
}

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
const API_BASE = (configuredApiUrl || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "")).replace(/\/$/, "");
const LEGACY_BOOKINGS_KEY = "challange_bookings";
const LEGACY_STUDENT_ID_MAP_KEY = "challange_legacy_student_id_map";
const LEGACY_CHALLENGE_TYPE_ID_MAP_KEY = "challange_legacy_challenge_type_id_map";

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE) {
    throw new Error("Backend URL is not configured. Set NEXT_PUBLIC_API_URL for the frontend deployment.");
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new Error("Cannot reach the backend. Start the backend server and check its database configuration.");
  }

  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || `Backend request failed (${response.status}).`);
  }
  return payload as T;
}

export async function getBookings(studentId: number): Promise<ChallengeBooking[]> {
  const query = new URLSearchParams({ studentId: String(studentId) });
  const result = await apiRequest<{ bookings: ChallengeBooking[] }>(`/api/bookings?${query}`);
  return importLegacyBookings(studentId, result.bookings);
}

async function importLegacyBookings(
  studentId: number,
  remoteBookings: ChallengeBooking[]
): Promise<ChallengeBooking[]> {
  if (typeof window === "undefined") return remoteBookings;

  let localBookings: ChallengeBooking[];
  try {
    const raw = window.localStorage.getItem(LEGACY_BOOKINGS_KEY);
    if (!raw) return remoteBookings;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return remoteBookings;
    localBookings = parsed as ChallengeBooking[];
  } catch {
    return remoteBookings;
  }

  let studentIdMap: Record<string, number> = {};
  let challengeTypeIdMap: Record<string, number> = {};
  try {
    studentIdMap = JSON.parse(window.localStorage.getItem(LEGACY_STUDENT_ID_MAP_KEY) ?? "{}") as Record<string, number>;
    challengeTypeIdMap = JSON.parse(window.localStorage.getItem(LEGACY_CHALLENGE_TYPE_ID_MAP_KEY) ?? "{}") as Record<string, number>;
  } catch { /* Old sessions may not have migration maps yet. */ }
  const remappedBookings = localBookings.map((booking) => ({
    ...booking,
    studentId: studentIdMap[String(booking.studentId)] ?? booking.studentId,
    challengeTypeId: challengeTypeIdMap[String(booking.challengeTypeId)] ?? booking.challengeTypeId,
  }));
  const legacyBookings = remappedBookings.filter((booking) => booking.studentId === studentId);
  if (!legacyBookings.length) return remoteBookings;

  const merged = [...remoteBookings];
  const importedIds = new Set<number>();
  for (const legacy of legacyBookings) {
    const normalizedPhone = (legacy.phoneNo ?? "").replace(/\D/g, "");
    const alreadyInDatabase = normalizedPhone && merged.some(
      (booking) => (booking.phoneNo ?? "").replace(/\D/g, "") === normalizedPhone
    );
    if (alreadyInDatabase) {
      importedIds.add(legacy.id);
      continue;
    }
    try {
      const { id, createdAt, ...fields } = legacy;
      const imported = await addBooking({ ...fields, deliveryStatus: legacy.deliveryStatus ?? "pending" });
      merged.push(imported);
      importedIds.add(id);
    } catch {
      // Keep records that could not be migrated so they can be retried later.
    }
  }

  if (importedIds.size) {
    const remaining = localBookings.filter((booking) => !importedIds.has(booking.id));
    if (remaining.length) window.localStorage.setItem(LEGACY_BOOKINGS_KEY, JSON.stringify(remaining));
    else window.localStorage.removeItem(LEGACY_BOOKINGS_KEY);
  }

  return merged.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export async function addBooking(entry: Omit<ChallengeBooking, "id" | "createdAt">): Promise<ChallengeBooking> {
  const result = await apiRequest<{ booking: ChallengeBooking }>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(entry),
  });
  return result.booking;
}

export async function updateBooking(
  id: number,
  changes: Omit<ChallengeBooking, "id" | "createdAt">
): Promise<ChallengeBooking> {
  const result = await apiRequest<{ booking: ChallengeBooking }>(`/api/bookings/${id}`, {
    method: "PUT",
    body: JSON.stringify(changes),
  });
  return result.booking;
}

export async function removeBooking(id: number, studentId: number): Promise<void> {
  const query = new URLSearchParams({ studentId: String(studentId) });
  await apiRequest<{ deleted: number }>(`/api/bookings/${id}?${query}`, { method: "DELETE" });
}

export async function claimBookingCashback(
  id: number,
  studentId: number
): Promise<{ booking: ChallengeBooking; account: { studentId: number; earnedAmount: number; paidAmount: number } }> {
  return apiRequest(`/api/bookings/${id}/claim-cashback`, {
    method: "POST",
    body: JSON.stringify({ studentId }),
  });
}
