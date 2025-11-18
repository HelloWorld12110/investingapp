# Production Readiness Checklist

## Configuration
- Set `mobile/app.json` `extra`: `EXPO_PUBLIC_GOOGLE_CLIENT_ID`, `API_BASE`, `BACKUP_URL`, `RPC_URL`, `ENTRY_POINT`, `APTOS_NETWORK`, `EVM_CHAINSET`, `EVM_CHAINS_MAINNET`.
- Backend `.env`: `MONGO_URI`, `GOOGLE_CLIENT_ID`, `CORS_ORIGIN`, `APTOS_NETWORK`, factory addresses, `INIT_CODE_HASH`.

## Security
- Keys encrypted locally (HKDF + AES‑GCM + HMAC).
- Backup gated by Google re‑auth + biometric.
- Sign‑out clears `encrypted_seed`, salt, addresses.
- HTTPS enforced; no cleartext traffic.

## Build
- Hermes enabled; minify and resource shrink in release.
- Release signing configured; build APK.

## Observability
- `/api/health` OK; Profile shows network + Backup API status.
- Optional crash reporting and redacted event logging.

## UX
- Deposit instructions and disclaimers.
- Determinism verification.
- Crypto self‑test.

## Testing
- Flow A/B/E functional.
- ConfigStatus General + chains OK.
- Device coverage and network scenario tests.

## Final
- No secrets in repo/logs; `.env` excluded.
- `npm ci`; `npx expo-doctor`; clean build.