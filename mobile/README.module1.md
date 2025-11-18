# Module 1: Onboarding, Keyless Keys, and Recovery

## Overview
Client-first self-custodial app with deterministic EVM addresses and encrypted seed backups. Onboarding uses Google sign-in, derives addresses, encrypts a local seed with AES-GCM and uploads ciphertext to backend. Recovery requires fresh Google re-auth and device biometric to decrypt locally.

## Flows
### Flow A: Onboarding
1. Google sign-in
2. Derive Aptos address and salt via Keyless
3. Generate local seed and encrypt (HKDF + AES-GCM)
4. Store encrypted seed in SecureStore and upload ciphertext
5. Derive counterfactual EVM addresses and create profile

### Flow B: Unlock/Session
1. Check existing handle
2. Google re-auth when accessing backups
3. Device biometric gating before local decrypt

### Flow E: Recovery
1. Google re-auth on new device
2. Fetch profile and download encrypted backup
3. Biometric gating and deterministic password key from handle + salt
4. Decrypt and rebind device

## Config Checklist
- EXPO_PUBLIC_GOOGLE_CLIENT_ID
- API_BASE
- RPC_URL
- ENTRY_POINT
- EVM chain factories and initCodeHash
- BACKUP_URL

## Security Posture
- Keys never leave device unencrypted
- Encrypted backups only on server (no plaintext)
- Fresh Google re-auth and biometric gating for backup access

## Testing
- Type-check
- Contract scripts compute initCodeHash and predict addresses
- On-device onboarding and recovery
