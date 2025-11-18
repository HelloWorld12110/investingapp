import { setItem } from '../utils/storage';
import { Aptos, AptosConfig, Network } from '@aptos-labs/ts-sdk';
import { signInWithGoogle } from './googleAuth';
import Constants from 'expo-constants';

export type KeylessLoginResult = {
  aptosAccountAddress: string;
  salt: string;
};

const SECURE_SALT_KEY = 'aptos_salt';
const SECURE_ADDRESS_KEY = 'aptos_address';

const aptosNetwork =
  (Constants.expoConfig?.extra?.APTOS_NETWORK as string) === 'mainnet'
    ? Network.MAINNET
    : Network.TESTNET;
const aptos = new Aptos(new AptosConfig({ network: aptosNetwork }));

export async function keylessLogin(): Promise<KeylessLoginResult> {
  // Acquire Google ID token via OIDC
  const googleClientId = Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
  const { idToken } = await signInWithGoogle(googleClientId);

  // Exchange with backend which forwards to Aptos Keyless relayer
  const apiBase = Constants.expoConfig?.extra?.API_BASE || 'http://localhost:4000';
  const res = await fetch(`${apiBase}/api/keyless/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Keyless login failed: ${t}`);
  }
  const data = (await res.json()) as KeylessLoginResult;
  await setItem(SECURE_SALT_KEY, data.salt);
  await setItem(SECURE_ADDRESS_KEY, data.aptosAccountAddress);
  return data;
}

function cryptoRandomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < bytes; i++) {
    arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// removed local hashing fallback; we rely on the official Keyless relayer


