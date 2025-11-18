import Constants from 'expo-constants'

export const GOOGLE_CLIENT_ID = String(Constants.expoConfig?.extra?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || Constants.expoConfig?.extra?.GOOGLE_CLIENT_ID || '')
export const BACKUP_URL = String(Constants.expoConfig?.extra?.BACKUP_URL || '')
export const BACKUP_TOKEN = String(Constants.expoConfig?.extra?.BACKUP_TOKEN || '')
export const RPC_URL = String(Constants.expoConfig?.extra?.RPC_URL || '')
export const ENTRY_POINT = String(Constants.expoConfig?.extra?.ENTRY_POINT || '')
