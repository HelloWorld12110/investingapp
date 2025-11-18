import * as SecureStore from 'expo-secure-store'
import { BACKUP_URL } from '../config/env'
import { signInWithGoogle } from './googleAuth'
import Constants from 'expo-constants'

export async function saveLocal(key: string, value: string) {
  await SecureStore.setItemAsync(key, value)
}

export async function loadLocal(key: string): Promise<string | null> {
  return await SecureStore.getItemAsync(key)
}

export async function removeLocal(key: string) {
  await SecureStore.deleteItemAsync(key)
}

export async function uploadBackup(userId: string, payload: string) {
  const clientId = String(Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '')
  const { idToken } = await signInWithGoogle(clientId)
  const res = await fetch(`${BACKUP_URL}/backup/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
    body: payload,
  })
  if (!res.ok) throw new Error('Backup upload failed')
}

export async function downloadBackup(userId: string): Promise<string> {
  const clientId = String(Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '')
  const { idToken } = await signInWithGoogle(clientId)
  const res = await fetch(`${BACKUP_URL}/backup/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  })
  if (!res.ok) throw new Error('Backup download failed')
  return await res.text()
}
