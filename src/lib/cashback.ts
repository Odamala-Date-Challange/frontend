import { apiRequest } from "@/lib/api-client";

export interface CashbackAccount {
  studentId: number;
  earnedAmount: number;
  paidAmount: number;
}

export async function getCashbackAccounts(accessToken: string): Promise<CashbackAccount[]> {
  const result = await apiRequest<{ accounts: CashbackAccount[] }>("/api/bookings/cashback", { headers: { Authorization: `Bearer ${accessToken}` } });
  return result.accounts;
}

export async function getCashbackAccount(studentId: number): Promise<CashbackAccount> {
  const result = await apiRequest<{ account: CashbackAccount }>(`/api/bookings/cashback/${studentId}`);
  return result.account;
}

export async function updateCashbackPaid(studentId: number, paidAmount: number, accessToken: string): Promise<CashbackAccount> {
  const result = await apiRequest<{ account: CashbackAccount }>(`/api/bookings/cashback/${studentId}`, {
    method: "PUT",
    body: JSON.stringify({ paidAmount }),
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return result.account;
}

export const mahallQrPayload = (studentId: number) => `SFADC-MAHALL:${studentId}`;
