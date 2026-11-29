# SONAE frontend patch — first implementation batch

This patch targets the existing Expo SDK 58 project at:

`SONAE/sonae_frontend/Sonae`

## Included

- Expo Router root stack and four bottom tabs (Home, Search, Library, Profile)
- Minimal dark theme tokens
- Persistent mini-player and full-screen player shell
- Search connected to `GET /api/music/search?query=...&page=...&limit=...`
- Cross-page search de-duplication by `externalId`
- Login and registration connected to `/api/auth/login` and `/api/auth/register`
- Secure session storage using `expo-secure-store`
- Audio service shell using SDK 58 `expo-audio`

## Apply the files

Extract this ZIP directly into the existing `sonae_frontend/Sonae` folder and allow it to merge with the existing `src` directory. It replaces only these starter files:

- `src/app/_layout.tsx`
- `src/app/index.tsx`

All other included files are new. The old `explore.tsx` starter route and old starter components are left untouched but are no longer referenced by the new navigation.

## Install dependencies

Run in PowerShell from the project root:

```powershell
npx expo install expo-audio expo-secure-store react-native-svg
npm install @tanstack/react-query zustand lucide-react-native
```

## Configure backend URL

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`:

- Android emulator: `http://10.0.2.2:5000`
- Physical phone: `http://YOUR_COMPUTER_LAN_IP:5000`
- Web / same computer: `http://localhost:5000`

The phone and computer must be on the same Wi-Fi network. Make sure Windows Firewall allows the backend port.

## Run checks

```powershell
npx tsc --noEmit
npx expo lint
npx expo start -c
```

## Backend contract assumptions

- Search: `GET /api/music/search` with `query`, `page`, and `limit` query parameters. Expected response includes `results`, `page`, `total`, `start`, and `hasMore`.
- Login: `POST /api/auth/login` with `{ "email", "password" }`, returning `{ "token" }`.
- Register: `POST /api/auth/register` with `{ "name", "email", "password" }`.
- Protected API calls use `Authorization: Bearer <token>`.

The login and register shapes match the auth controller that was inspected. Verify the local backend search route and whether it is mounted at `/api/music/search` before testing search, because the currently shared GitHub snapshot does not include the latest local music-search files.

## Playback status

The player shell is in place, but the currently described search/catalog backend response does not guarantee a playable stream URL. The UI deliberately does not pretend to stream when `streamUrl` is missing. A later backend endpoint must return a legally authorised playable source before playback can be enabled end-to-end. Artwork fields are optional and use a placeholder when missing.
