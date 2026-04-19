# Voice Agent

Real-time voice assistant using LiveKit Agents with Deepgram STT, Google Gemini LLM, and ElevenLabs TTS.

## Prerequisites

- Node.js >= 20
- API keys for Deepgram, Google AI (Gemini), and ElevenLabs

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in your API keys
cp .env.example .env
# Edit .env with your keys

# 3. Run in console mode (uses local mic/speakers, no LiveKit server needed)
npm run console

# Or run in dev mode with auto-reload
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run console` | Run agent in console mode (local audio devices) |
| `npm run dev` | Run in dev mode with file watching |
| `npm run build` | Compile TypeScript to dist/ |
| `npm start` | Run compiled JS from dist/ |
| `npm run list-devices` | List available audio input/output devices |

## Architecture

```
Microphone → USB Audio CODEC → LiveKit Agent
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
               Silero VAD    Deepgram STT    Gemini LLM
                             (Nova-3)              │
                                            ElevenLabs TTS
                                                   │
                                          USB Audio CODEC → Speakers
```

## Environment Variables

See `.env.example` for the full list. Key variables:

- `DEEPGRAM_API_KEY` — Deepgram STT (get at https://console.deepgram.com)
- `GOOGLE_API_KEY` — Gemini LLM (get at https://aistudio.google.com/apikey)
- `ELEVENLABS_API_KEY` — ElevenLabs TTS (get at https://elevenlabs.io/app/settings/api-keys)
- `ELEVENLABS_VOICE_ID` — ElevenLabs voice ID (optional, defaults to "rachel")

## Console Mode

Console mode runs the agent directly in your terminal using local audio devices. No LiveKit server required. This is the fastest way to test.

```bash
npm run console
```

To use a specific audio device (e.g., USB Audio CODEC from a mixer):

```bash
npx tsx src/agent.ts console --input-device "USB Audio CODEC" --output-device "USB Audio CODEC"
```

## Building for Production

```bash
npm run build
npm start
```

## Reference

- [LiveKit Agents Node.js Docs](https://docs.livekit.io/reference/agents-js/)
- [Voice Pipeline Agent Example](https://github.com/livekit-examples/voice-pipeline-agent-node)
- [PLAN.md](./PLAN.md) — Full implementation plan
