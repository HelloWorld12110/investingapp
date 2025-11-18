import Constants from 'expo-constants';

const API_BASE = Constants.expoConfig?.extra?.API_BASE || 'http://localhost:4000';

export type CreateProfilePayload = {
  handle: string;
  aptos_account_address: string;
  aptos_salt: string;
  evm_addresses: Record<string, string>;
  solana_address?: string; // Made optional since Solana is skipped
};

export async function checkHandleAvailable(handle: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/profile/check-handle/${encodeURIComponent(handle)}`);
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.available);
}

export async function createProfile(payload: CreateProfilePayload): Promise<void> {
  const res = await fetch(`${API_BASE}/api/profile/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Create profile failed: ${err}`);
  }
}

export async function getProfile(handle: string) {
  const res = await fetch(`${API_BASE}/api/profile/${encodeURIComponent(handle)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch profile: ${res.statusText}`);
  }
  return res.json();
}
