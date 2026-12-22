export type WhatsappConnectionStatus = "disconnected" | "connecting" | "qr" | "connected";

export interface WhatsappStatusResponse {
  status: WhatsappConnectionStatus;
  qr: string | null;
  connectedAt: string | null;
  phoneNumber: string | null;
  pushName: string | null;
  lastError: string | null;
}

export interface WhatsappPackTemplate {
  packCount: number;
  imageUrl: string;
  message: string;
}

export interface WhatsappTemplate {
  imageUrl: string;
  message: string;
  packTemplates?: WhatsappPackTemplate[];
  updatedAt: string | null;
}
export type WhatsappTemplateEvent = "booking" | "payment_receipt";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? "";
const API_BASE = (configuredApiUrl || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "")).replace(/\/$/, "");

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
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(`Could not reach the backend API at ${API_BASE}. Make sure the backend server is running.`);
  }

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || "WhatsApp request failed.");
  }
  return data;
}

export function getWhatsappStatus(): Promise<WhatsappStatusResponse> {
  return apiRequest<WhatsappStatusResponse>("/api/whatsapp/status");
}

export function connectWhatsapp(refresh = false): Promise<WhatsappStatusResponse> {
  return apiRequest<WhatsappStatusResponse>("/api/whatsapp/connect", {
    method: "POST",
    body: JSON.stringify({ refresh }),
  });
}

export function requestWhatsappPairingCode(
  phoneNumber: string,
): Promise<{ pairingCode: string | null } & WhatsappStatusResponse> {
  return apiRequest<{ pairingCode: string | null } & WhatsappStatusResponse>("/api/whatsapp/pair-code", {
    method: "POST",
    body: JSON.stringify({ phoneNumber }),
  });
}

export function stopWhatsappConnection(): Promise<WhatsappStatusResponse> {
  return apiRequest<WhatsappStatusResponse>("/api/whatsapp/stop", {
    method: "POST",
  });
}

export async function getWhatsappTemplate(event: WhatsappTemplateEvent = "booking"): Promise<WhatsappTemplate> {
  const data = await apiRequest<{ template: WhatsappTemplate }>(`/api/whatsapp/templates/${event}`);
  return data.template;
}

export async function saveWhatsappTemplate(input: {
  imageUrl: string;
  message: string;
  packTemplates?: WhatsappPackTemplate[];
}, event: WhatsappTemplateEvent = "booking"): Promise<WhatsappTemplate> {
  const data = await apiRequest<{ template: WhatsappTemplate }>(`/api/whatsapp/templates/${event}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.template;
}

export function sendWhatsappMessage(input: {
  phoneNo: string;
  imageUrl?: string;
  message?: string;
}): Promise<{ sent: boolean; jid: string }> {
  return apiRequest<{ sent: boolean; jid: string }>("/api/whatsapp/send", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface WhatsappPendingItem {
  bookingId: number;
  name: string;
  phoneNo: string;
  packCount: number;
  needsBooking: boolean;
  needsReceipt: boolean;
}

export interface WhatsappPendingSummary {
  pendingBookingCount: number;
  pendingReceiptCount: number;
  totalPending: number;
  sendingPending?: boolean;
  items: WhatsappPendingItem[];
}

export function getPendingWhatsappMessages(): Promise<WhatsappPendingSummary> {
  return apiRequest<WhatsappPendingSummary>("/api/whatsapp/pending");
}

export function sendPendingWhatsappMessages(): Promise<{
  started: boolean;
  totalScanned: number;
  sendingPending: boolean;
}> {
  return apiRequest<{
    started: boolean;
    totalScanned: number;
    sendingPending: boolean;
  }>("/api/whatsapp/send-pending", {
    method: "POST",
  });
}
