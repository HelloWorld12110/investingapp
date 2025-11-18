# InvestingApp — Mobile + Backend (Windows)

## Overview
- Mobile app (React Native 0.81.5, Expo SDK 54) built as a release APK for emulator testing
- Backend API (Express 5, Mongoose 8) for profile, keyless login, health checks
- Emulator reaches host backend via `http://10.0.2.2:4000`

## Prerequisites
- Node.js `>=20` and npm `>=9`
- Java JDK `17`
- Android Studio with SDK Platform `36` and Build-tools `36.0.0`
- Git with SSH configured (your key in `C:\Users\mahar\.ssh`)

Verify tools: `node -v`, `npm -v`, `javac -version`, `adb version`, `git --version`

## Project Layout
- `mobile` — React Native app
- `mobile/backend` — Node/Express API
- Android package/activity: `com.investingapp.mobile/.MainActivity`

## Configuration
- `mobile/app.json` → `expo.extra` values
  - `API_BASE`: `http://10.0.2.2:4000` for Android emulator
  - `BACKUP_URL`: same as API base for local testing
  - `EXPO_PUBLIC_GOOGLE_CLIENT_ID`: your Google OAuth client ID
  - RPC/chain config values for testnets
- Do not commit secrets. Backend uses `.env` (see `.env.example`).

## Backend Setup
```
cd mobile/backend
npm install
npx ts-node src/index.ts
```
Health check (host): `http://localhost:4000/api/health` → `{"ok":true}`

## Mobile Setup (Release APK on Emulator)
```
cd mobile
npm install
cd android
./gradlew.bat clean
./gradlew.bat assembleRelease
```
Install to emulator:
```
adb devices
adb install -r .\app\build\outputs\apk\release\app-release.apk
```
Launch the app:
```
adb shell am start -W -n com.investingapp.mobile/.MainActivity
```
The app uses `http://10.0.2.2:4000` to reach the host backend.

## Optional: Dev Client Flow
```
cd mobile
npm run start
# press 'a' to open Android, or
expo start --android
```
Use only if you want live reload via Metro.

## Troubleshooting
- Backend unreachable in app
  - Confirm backend on host: `http://localhost:4000/api/health`
  - Ensure `API_BASE` in `mobile/app.json` is `http://10.0.2.2:4000`
  - Rebuild and reinstall APK after changing `app.json`
- App launch issues
  - Logcat: `adb logcat -d -v time -s AndroidRuntime,ReactNativeJS`
  - Entry file: `mobile/index.js` registers the app with `registerRootComponent(App)`
- Clean native builds
  - Stop Gradle: `cd mobile/android && ./gradlew.bat --stop`
  - Delete: `mobile/android/app/build`, `mobile/android/build`
  - Rebuild: `./gradlew.bat clean && ./gradlew.bat assembleRelease`

## Versions Snapshot
- React Native `0.81.5`, React `19.1.0`, Expo SDK `54`, Hermes enabled
- Kotlin `2.1.20`, Gradle wrapper `8.14.3`
- Mobile libs: `expo-constants`, `expo-secure-store`, `expo-web-browser`, `react-native-gesture-handler`, `react-native-screens`, `ethers`, `@stablelib/chacha20poly1305`
- Backend libs: `express`, `mongoose`, `zod`, `google-auth-library`, `helmet`, `cors`

## Security Notes
- Keep `.env` and keys out of Git; keystores ignored by `.gitignore`
- Use `helmet` and `express-rate-limit` in production

## Git
Initial push is configured to `git@github.com:HelloWorld12110/investingapp.git` using your SSH key in `C:\Users\mahar\.ssh`.
To push updates:
```
# From the repo root (this folder)
git add -A
git commit -m "chore: update"
git push
```