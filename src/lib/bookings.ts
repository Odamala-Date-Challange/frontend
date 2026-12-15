export interface ChallengeBooking {
  id: number;
  studentId: number;
  challengeTypeId: number;
  packCount: number;
  name?: string;
  address?: string;
  phoneNo?: string;
  whatsappNo?: string;
  paymentAmount?: number;
  paymentStatus?: "paid" | "partially_paid" | "pay_later";
  deliveryStatus?: "pending" | "delivered";
  createdAt: string;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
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
  return result.bookings;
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
