# ProNounce

A mobile accent training app that transforms your recorded voice into a native American accent using ElevenLabs Speech-to-Speech AI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/db run push` — push DB schema changes to Postgres
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/mobile run typecheck` — typecheck mobile app only

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + multer (file uploads) + bcryptjs + jsonwebtoken + fluent-ffmpeg
- DB: PostgreSQL + Drizzle ORM (`lib/db`) — users, library_items, audio_chunks tables
- Mobile: Expo (React Native) with expo-router, expo-av (audio recording/playback)
- AI: ElevenLabs Speech-to-Speech via Replit Connectors SDK
- OCR: Google Gemini 2.5 Flash via Replit AI Integrations
- PDF: pdftotext (system Poppler binary) + GCS object storage
- Merge: system ffmpeg (fluent-ffmpeg) for crossfade merging of audio chunks
- Auth: JWT (bcryptjs + jsonwebtoken), token stored in expo-secure-store
- Storage: PostgreSQL (cloud, DB-backed library) + GCS (PDFs)
- Design: Deep Charcoal (#121212) + Electric Cyan (#00D4FF) + Cyber Gold (#FFD700)

## Where things live

### Mobile screens
- `artifacts/mobile/app/auth.tsx` — Login / Register screen (auth gate)
- `artifacts/mobile/app/(tabs)/index.tsx` — Launchpad / Home screen (4 pillars)
- `artifacts/mobile/app/(tabs)/library.tsx` — My Library (DB-backed, with PDF support)
- `artifacts/mobile/app/scenarios.tsx` — 60 real-life scenario grid browser
- `artifacts/mobile/app/scanner.tsx` — Vision Scanner (Gemini OCR)
- `artifacts/mobile/app/vault.tsx` — Personal Vault (paste/type text)
- `artifacts/mobile/app/pdf-vault.tsx` — PDF Vault (upload + page picker)
- `artifacts/mobile/app/training.tsx` — Training Studio + Mirror Dashboard + Merge & Finish
- `artifacts/mobile/hooks/useAuth.tsx` — AuthContext (JWT in SecureStore, includes updateProfile)
- `artifacts/mobile/hooks/useLibraryApi.ts` — Library CRUD via API (DB-backed, completedBlocks + isCompleted)
- `artifacts/mobile/hooks/useAudioAssets.ts` — Audio asset CRUD (save/load/delete merged sessions)
- `artifacts/mobile/constants/scenarios.ts` — All 60 scenario scripts (field: `text`)
- `artifacts/mobile/constants/colors.ts` — Design tokens (dark luxury theme)
- `artifacts/mobile/metro.config.js` — Patched to exclude GCS temp dirs from Metro watcher

### API server routes
- `artifacts/api-server/src/routes/auth.ts` — POST /api/auth/register, /login, GET /api/auth/me
- `artifacts/api-server/src/routes/library.ts` — GET/POST/PUT/DELETE /api/library (JWT-protected)
- `artifacts/api-server/src/routes/elevenlabs.ts` — Speech-to-Speech proxy (streaming)
- `artifacts/api-server/src/routes/ocr.ts` — Gemini Vision OCR endpoint
- `artifacts/api-server/src/routes/pdf.ts` — Upload PDF to GCS + pdftotext page extraction
- `artifacts/api-server/src/routes/merge.ts` — POST /api/merge/audio (FFmpeg crossfade merge)
- `artifacts/api-server/src/middlewares/auth.ts` — JWT Bearer middleware
- `artifacts/api-server/src/lib/jwt.ts` — signToken / verifyToken helpers

### Database schema
- `lib/db/src/schema/users.ts` — users table (id, email, passwordHash, displayName, elevenLabsVoiceId, nativeAccent)
- `lib/db/src/schema/library.ts` — library_items table (userId FK, sourceType enum, metadata JSON, progress, completedBlocks[], isCompleted, PDF fields)
- `lib/db/src/schema/audio_chunks.ts` — audio_chunks table (libraryItemId FK, storageKey)
- `lib/db/src/schema/audio_assets.ts` — audio_assets table (sourceId FK, originalAudioUrl, proAudioUrl, durationMs, performanceScore)

## Architecture decisions

- ElevenLabs Speech-to-Speech proxied through Express via Replit Connectors SDK (uses `/stream` endpoint for lower latency). API key never touches mobile client.
- Gemini vision OCR called server-side via Replit AI Integrations.
- JWT auth: bcryptjs hash + jsonwebtoken signed with SESSION_SECRET. Token stored in expo-secure-store (native keychain).
- Auth gate in `_layout.tsx` redirects unauthenticated users to `/auth` screen.
- PDF text extraction uses system `pdftotext` (Poppler) via child_process — avoids canvas/DOM dependency issues of pdfjs-dist. PDFs stored in GCS (object storage).
- FFmpeg merge uses system binary at `/nix/store/.../bin/ffmpeg` via fluent-ffmpeg. 100ms crossfade between chunks.
- Library progress persisted in PostgreSQL (DB-backed), replacing AsyncStorage. Includes chunkIndex, progressPercentage, lastPageRead for PDF items.
- Noise suppression during recording: custom HIGH_QUALITY preset with mono channel, 44.1kHz, 128kbps AAC.
- Text chunked into 40-word blocks for ElevenLabs to minimize latency.
- Scenario grid uses 2-column FlatList with per-category accent colors.
- "Merge & Finish" button: collects all pro audio data URLs, sends to /api/merge/audio, plays merged result.
- Metro config excludes GCS temp dirs (teeny-request) from file watcher to prevent ENOENT crash.

## Product — 4 Input Pillars

1. **Daily Tutor** — 60 scenarios in a 2-column grid, filterable by category (color-coded)
2. **PDF Vault** — Upload PDF → page picker with scrubber → extract page text → train
3. **Vision Scanner** — Photo → Gemini OCR → editable text → train
4. **Personal Vault** — Paste/type text manually → train

## Training Studio features
- Full-screen text display with chunk progress bar
- Animated mic button with pulse effect
- Noise suppression during recording (mono 44.1kHz AAC)
- Mirror Dashboard: Original vs Pro Version side-by-side with waveform visualizer
- "Merge & Finish" button: stitches all pro chunks into one crossfade-merged MP3

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Create account |
| POST | /api/auth/login | — | Login, returns JWT |
| GET | /api/auth/me | JWT | Get current user |
| GET | /api/library | JWT | List library items |
| POST | /api/library | JWT | Create library item |
| PUT | /api/library/:id/progress | JWT | Update progress |
| DELETE | /api/library/:id | JWT | Delete item |
| POST | /api/pdf/upload | JWT | Upload PDF to GCS |
| GET | /api/pdf/:id/page/:n | JWT | Extract page n text |
| POST | /api/elevenlabs/speech-to-speech | — | S2S transform |
| POST | /api/merge/audio | JWT | Merge audio chunks |
| POST | /api/ocr/extract | — | Gemini OCR |
| GET | /api/healthz | — | Health check |
| PUT | /api/auth/profile | JWT | Update displayName / voice ID / accent |
| GET | /api/audio-assets/:sourceId | JWT | List saved sessions for a library item |
| POST | /api/audio-assets | JWT | Save merged audio session |
| DELETE | /api/audio-assets/:id | JWT | Delete a saved session |

## Gotchas

- The Expo app reads `EXPO_PUBLIC_DOMAIN` for API calls — injected by the workflow dev script.
- Scenario content field is `text` (not `script`).
- `pdf-parse` npm package crashes on startup when bundled with esbuild (reads test file). Use system `pdftotext` instead.
- `@google-cloud/storage` creates temp dirs under `teeny-request` that break Metro's file watcher. Excluded in metro.config.js via `blockList`.
- `drizzle-orm` must resolve the same peer-dep instance across `@workspace/db` and `@workspace/api-server`. Both need `pg` and `@types/pg` as deps.
- `fluent-ffmpeg` needs `setFfmpegPath()` to point to the Nix store binary.
- `expo-file-system` v55 uses a class-based API (no `documentDirectory` static property).
