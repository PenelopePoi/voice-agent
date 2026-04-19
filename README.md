# Voice Agent

Real-time voice assistant powered by LiveKit Agents. Speaks and listens through local audio hardware (mixer + USB Audio CODEC) using Deepgram for speech-to-text, Google Gemini for conversation, and ElevenLabs for text-to-speech.

## Features

- **Real-time voice conversation** -- speak naturally and get spoken responses
- **Streaming STT** -- Deepgram Nova-3 transcribes speech as you talk
- **Gemini LLM** -- Google Gemini 2.0 Flash generates conversational responses
- **ElevenLabs TTS** -- natural-sounding speech output (supports voice cloning)
- **Silero VAD** -- local voice activity detection, runs on CPU
- **Console mode** -- use local mic and speakers directly, no LiveKit server needed
- **Hardware mixer support** -- designed for USB Audio CODEC (Burr-Brown/TI @ 44.1kHz)
- **Barge-in support** -- interrupt the agent mid-sentence

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js >= 20, TypeScript |
| Agent Framework | LiveKit Agents (`@livekit/agents`) |
| Voice Activity Detection | Silero VAD (local, CPU) |
| Speech-to-Text | Deepgram Nova-3 (streaming) |
| LLM | Google Gemini 2.0 Flash |
| Text-to-Speech | ElevenLabs Turbo v2.5 |
| Dev Tooling | tsx (watch mode), TypeScript 5.x |

## Requirements

- **Node.js >= 20**
- API keys for:
  - [Deepgram](https://console.deepgram.com) (STT)
  - [Google AI / Gemini](https://aistudio.google.com/apikey) (LLM)
  - [ElevenLabs](https://elevenlabs.io/app/settings/api-keys) (TTS)
- Optional: LiveKit server (only needed for room-based / cloud mode)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in your API keys
cp .env.example .env
# Edit .env with your keys

# 3. Run in console mode (local mic/speakers, no LiveKit server needed)
npm run console

# Or run in dev mode with auto-reload
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run console` | Run agent in console mode (local audio devices) |
| `npm run dev` | Run in dev mode with file watching and auto-reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled JS from `dist/` |
| `npm run list-devices` | List available audio input/output devices |

## Environment Variables

Copy `.env.example` to `.env` and fill in your keys:

| Variable | Required | Description |
|----------|----------|-------------|
| `DEEPGRAM_API_KEY` | Yes | Deepgram STT API key |
| `GOOGLE_API_KEY` | Yes | Google Gemini API key |
| `ELEVENLABS_API_KEY` | Yes | ElevenLabs TTS API key |
| `ELEVENLABS_VOICE_ID` | No | ElevenLabs voice ID (defaults to "rachel") |
| `LIVEKIT_URL` | No | LiveKit server URL (console mode does not need this) |
| `LIVEKIT_API_KEY` | No | LiveKit API key (console mode does not need this) |
| `LIVEKIT_API_SECRET` | No | LiveKit API secret (console mode does not need this) |

## Architecture

```
Microphone --> Mixer --> USB Audio CODEC (44.1kHz)
                              |
                       LiveKit Agent (Node.js)
                              |
              +---------------+---------------+
              |               |               |
         Silero VAD    Deepgram STT     Gemini LLM
                       (Nova-3)               |
                                        ElevenLabs TTS
                                              |
                                   USB Audio CODEC --> Speakers
```

## Project Structure

```
voice-agent/
  src/
    agent.ts              # Main agent entry point (VAD + STT + LLM + TTS pipeline)
    prompts/
      system.ts           # System prompt / persona definition
  scripts/
    list-devices.ts       # Enumerate audio I/O devices
  .env.example            # Environment variable template
  PLAN.md                 # Full implementation plan and roadmap
  package.json
  tsconfig.json
```

## Console Mode

Console mode runs the agent directly in your terminal using local audio devices. No LiveKit server required.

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

## References

- [LiveKit Agents Node.js Docs](https://docs.livekit.io/reference/agents-js/)
- [Voice Pipeline Agent Example](https://github.com/livekit-examples/voice-pipeline-agent-node)
- [PLAN.md](./PLAN.md) -- Full implementation plan and roadmap

## License

MIT
