import { apiRequest } from "@/lib/api-client";

export interface OwnerAccount {
  id: number;
  username: string;
  createdAt: string;
}

export interface OwnerLoginResult {
  username: string;
  accessToken: string;
  isAdmin: boolean;
}

export function loginOwner(username: string, password: string) {
  return apiRequest<OwnerLoginResult>("/api/owners/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

function authHeaders(accessToken: string): HeadersInit {
  return { Authorization: `Bearer ${accessToken}` };
}

export async function getOwners(accessToken: string): Promise<OwnerAccount[]> {
  const result = await apiRequest<{ owners: OwnerAccount[] }>("/api/owners", { headers: authHeaders(accessToken) });
  return result.owners;
}

export async function addOwner(username: string, password: string, accessToken: string): Promise<OwnerAccount> {
  const result = await apiRequest<{ owner: OwnerAccount }>("/api/owners", {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ username, password }),
  });
  return result.owner;
}

export async function deleteOwner(id: number, accessToken: string): Promise<void> {
  await apiRequest<{ deleted: number }>(`/api/owners/${id}`, { method: "DELETE", headers: authHeaders(accessToken) });
}
