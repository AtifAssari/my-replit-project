# ProNounce

A mobile accent training app that transforms your recorded voice into a native American accent using ElevenLabs Speech-to-Speech AI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/mobile run typecheck` — typecheck mobile app only

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + multer (file uploads)
- Mobile: Expo (React Native) with expo-router, expo-av (audio recording/playback)
- AI: ElevenLabs Speech-to-Speech via Replit Connectors SDK
- OCR: Google Gemini 2.5 Flash via Replit AI Integrations
- Storage: AsyncStorage (local library persistence)
- Design: Deep Charcoal (#121212) + Electric Cyan (#00D4FF) + Cyber Gold (#FFD700)

## Where things live

- `artifacts/mobile/app/(tabs)/index.tsx` — Launchpad / Home screen
- `artifacts/mobile/app/(tabs)/library.tsx` — My Library screen
- `artifacts/mobile/app/scenarios.tsx` — 60 real-life scenario browser
- `artifacts/mobile/app/scanner.tsx` — Vision Scanner (Gemini OCR)
- `artifacts/mobile/app/vault.tsx` — Personal Vault (paste/type text)
- `artifacts/mobile/app/training.tsx` — Training Studio + Mirror Dashboard
- `artifacts/mobile/constants/scenarios.ts` — All 60 scenario scripts
- `artifacts/mobile/constants/colors.ts` — Design tokens (dark luxury theme)
- `artifacts/api-server/src/routes/elevenlabs.ts` — Speech-to-Speech proxy
- `artifacts/api-server/src/routes/ocr.ts` — Gemini Vision OCR endpoint

## Architecture decisions

- ElevenLabs Speech-to-Speech is proxied through the Express API server using Replit Connectors SDK — API key never touches the mobile client.
- Gemini vision OCR is called server-side via Replit AI Integrations (no user API key needed).
- Text is chunked into 40-word blocks before training to keep ElevenLabs latency low.
- Library progress is persisted in AsyncStorage (device-local) with chunkIndex tracking for resume.
- Design uses a forced dark palette (Deep Charcoal) for both light and dark system modes to maintain the luxury brand identity.

## Product

- 3 Input Pillars: Daily Tutor (60 scenarios), Vision Scanner (photo→text via Gemini OCR), Personal Vault (paste/type)
- Training Studio: full-screen text display, animated mic button, chunk-by-chunk recording
- Mirror Dashboard: side-by-side Original vs Pro Version playback with waveform visualizer
- My Library: persistent training history with progress tracking and resume support

## Gotchas

- The Expo app reads `EXPO_PUBLIC_DOMAIN` for API calls — this is injected by the workflow dev script.
- OCR `/api/ocr/extract` expects a multipart form POST with field `image`.
- ElevenLabs S2S `/api/elevenlabs/speech-to-speech` expects multipart form with `audio` + `voice_id`.
- The training screen handles audio as data URLs for cross-platform playback of ElevenLabs response.
