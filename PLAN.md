Once p# Voice Agent Implementation Plan




## LiveKit Agents + Deepgram + Claude/Gemini + ElevenLabs

**Target Stack:** TypeScript / Node.js (>= 20)
**Date:** 2026-04-04

---

## 1. Architecture Overview

```
Mixer (mics) --> USB Audio CODEC (Burr-Brown/TI @ 44.1kHz)
                        |
                   [macOS Core Audio - default I/O device]
                        |
              LiveKit Agent (Node.js)
              Console Mode w/ device selection
                        |
         +--------------+--------------+
         |              |              |
    Silero VAD    Deepgram STT    LLM (Claude/Gemini)
                  (Nova-3 stream)       |
                                   ElevenLabs TTS
                                        |
                               USB Audio CODEC (output)
                               (speakers/monitors)
```

**Key Insight:** LiveKit Agents Node.js supports **console mode**, which runs the agent directly in your terminal using local audio devices -- no LiveKit server, no browser, no rooms. This is the fastest path to a working voice agent with your hardware mixer setup.

---

## 2. npm Packages

### Core Framework
```
@livekit/agents           ^1.0.x    # Agent framework core
@livekit/rtc-node         ^0.x      # Realtime communication (native bindings)
```

### Plugins
```
@livekit/agents-plugin-silero       # VAD (Voice Activity Detection, runs locally on CPU)
@livekit/agents-plugin-deepgram     # STT (Nova-3 streaming)
@livekit/agents-plugin-elevenlabs   # TTS (voice cloning capable)
@livekit/agents-plugin-google       # LLM - Gemini (via @google/genai SDK)
@livekit/agents-plugin-openai       # LLM - Claude via OpenAI-compatible mode (fallback option)
```

### Dev / Tooling
```
typescript                ^5.x
tsx                       ^4.x      # Run TS directly, auto-reload
dotenv                    ^16.x
zod                       ^3.x      # Schema validation (optional)
```

### Important Note on Anthropic/Claude
There is **no** `@livekit/agents-plugin-anthropic` for Node.js as of April 2026. Two paths to use Claude:

1. **`@livekit/agents-plugin-openai`** with `openai.LLM.withClaude()` or a custom base URL pointing to Anthropic's OpenAI-compatible endpoint (if available).
2. **Direct Anthropic SDK integration** -- use `@anthropic-ai/sdk` and wrap it as a custom LLM provider implementing LiveKit's LLM interface.
3. **Use Gemini instead** via `@livekit/agents-plugin-google` -- this has first-class Node.js support and you already have a Gemini API key from the Xela project.

**Recommendation:** Start with Gemini (`@livekit/agents-plugin-google`) for fastest integration, then add Claude as a swappable LLM later.

---

## 3. Environment Variables

Create `.env` in project root:

```bash
# LiveKit (only needed for server/cloud mode, NOT console mode)
LIVEKIT_URL=ws://localhost:7880
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=secret

# Deepgram STT
DEEPGRAM_API_KEY=<your-deepgram-key>

# LLM - Gemini (primary)
GOOGLE_API_KEY=<your-gemini-key>      # From Xela project

# LLM - Claude (secondary/future)
ANTHROPIC_API_KEY=<your-anthropic-key> # From Xela project

# ElevenLabs TTS
ELEVENLABS_API_KEY=<your-elevenlabs-key>
ELEVENLABS_VOICE_ID=<voice-id>        # Set after cloning (Step 9)
```

**Get API Keys:**
- Deepgram: https://console.deepgram.com (free $200 credit on signup)
- ElevenLabs: https://elevenlabs.io/app/settings/api-keys (Starter plan $5/mo = 30K chars)
- Gemini: Already in Xela project Firebase config or https://aistudio.google.com/apikey
- Anthropic: Already in Xela project or https://console.anthropic.com

---

## 4. Project Structure

```
voice-agent/
  PLAN.md                  # This file
  package.json
  tsconfig.json
  .env                     # API keys (gitignored)
  .env.example             # Template without secrets
  .gitignore
  src/
    agent.ts               # Main agent entry point
    llm/
      gemini.ts            # Gemini LLM config
      claude.ts            # Claude LLM config (future)
    prompts/
      system.ts            # System prompt / persona definition
    voice/
      clone.ts             # ElevenLabs voice cloning utility
      tts-config.ts        # TTS voice settings
    utils/
      audio-devices.ts     # List/select audio devices helper
      logger.ts            # Structured logging
  scripts/
    list-devices.ts        # Print available audio I/O devices
    clone-voice.ts         # Record + upload voice sample to ElevenLabs
    test-tts.ts            # Test TTS output through USB codec
    test-stt.ts            # Test STT with mixer mic input
  recordings/              # Voice clone samples (gitignored)
```

---

## 5. Audio Routing

### Primary Path: Console Mode (Recommended for Local Dev)

Console mode uses local audio devices directly. No LiveKit server needed.

```bash
# List available audio devices
npx tsx scripts/list-devices.ts

# Run agent with USB Audio CODEC as both input and output
npx tsx src/agent.ts console \
  --input-device "USB Audio CODEC" \
  --output-device "USB Audio CODEC"
```

The USB Audio CODEC (Burr-Brown/TI) at 44.1kHz receives all mixer channels as a stereo sum. LiveKit's audio pipeline internally resamples to 16kHz mono for STT (Deepgram/Silero requirement). TTS output is sent back through the same device.

### Alternative Path: BlackHole Routing (For Multi-App Scenarios)

If you need to route agent audio to/from other apps (DAW, OBS, etc.):

```bash
# Create Multi-Output Device in Audio MIDI Setup:
# 1. Open /Applications/Utilities/Audio MIDI Setup.app
# 2. Click "+" -> Create Multi-Output Device
# 3. Check: USB Audio CODEC + BlackHole 2ch
# 4. Set USB Audio CODEC as clock source (44.1kHz master)

# Route agent output to BlackHole for capture by other apps
# Use SwitchAudioSource to verify routing:
SwitchAudioSource -a          # List all devices
SwitchAudioSource -t output   # Show current output
```

### Audio Signal Chain
```
Microphones
    |
  Mixer (gain staging, EQ, compression)
    |
  USB Audio CODEC IN (analog -> digital @ 44.1kHz)
    |
  macOS Core Audio
    |
  LiveKit Agent (captures via @livekit/rtc-node)
    |
  Silero VAD (local, detects speech)
    |
  Deepgram Nova-3 (streaming STT, resampled to 16kHz)
    |
  Gemini / Claude (LLM generates response text)
    |
  ElevenLabs (TTS generates audio)
    |
  LiveKit Agent (plays back via @livekit/rtc-node)
    |
  USB Audio CODEC OUT (digital -> analog)
    |
  Monitors / Headphones
```

---

## 6. LiveKit Server Setup

### Option A: Console Mode (No Server Needed) -- START HERE

Console mode is the simplest path. The agent runs entirely in your terminal with direct audio device access. No LiveKit server, no rooms, no participants. Just your mic and speakers.

### Option B: Local LiveKit Server (For Room-Based Testing)

```bash
# Install via Homebrew
brew update && brew install livekit

# Run in dev mode (API key: "devkey", secret: "secret")
livekit-server --dev

# Server runs at ws://127.0.0.1:7880
# Dashboard at http://localhost:7880
```

When to use server mode:
- Testing with a web frontend (browser-based client joins the room)
- Multi-participant scenarios
- Production simulation

### Option C: LiveKit Cloud (For Production / Remote Access)

- Sign up at https://cloud.livekit.io
- Free tier: 1,000 agent minutes + 5,000 WebRTC minutes/month
- Generate project API key and secret from dashboard
- Update `.env` with cloud URL and credentials

---

## 7. Step-by-Step Implementation Order

### Phase 1: Scaffold and Verify Audio (30 min)

1. `mkdir voice-agent && cd voice-agent`
2. `npm init -y`
3. `npm install @livekit/agents @livekit/rtc-node @livekit/agents-plugin-silero tsx typescript dotenv`
4. Create `tsconfig.json` with `"module": "nodenext"`, `"target": "es2022"`
5. Write `scripts/list-devices.ts` -- enumerate audio devices, confirm USB Audio CODEC appears
6. Write minimal `src/agent.ts` with just VAD -- verify it detects speech from mixer mic

### Phase 2: Add STT (30 min)

7. `npm install @livekit/agents-plugin-deepgram`
8. Add Deepgram STT to agent pipeline with Nova-3 model
9. Run in console mode, speak into mixer mic, verify transcription prints to terminal
10. Test with various speech patterns, background noise levels

### Phase 3: Add LLM (30 min)

11. `npm install @livekit/agents-plugin-google`
12. Configure Gemini LLM with system prompt
13. Write system prompt in `src/prompts/system.ts` (define agent persona, behavior rules)
14. Verify: speak -> transcription -> LLM response text appears in terminal

### Phase 4: Add TTS (30 min)

15. `npm install @livekit/agents-plugin-elevenlabs`
16. Configure ElevenLabs TTS with a default stock voice (e.g., "Rachel")
17. Full pipeline test: speak into mixer -> hear response through USB codec output
18. Tune: adjust ElevenLabs voice settings (stability, similarity_boost, style)

### Phase 5: Full VoicePipelineAgent (1 hr)

19. Assemble complete `VoicePipelineAgent` with all four components:
    ```
    VAD:  Silero
    STT:  Deepgram Nova-3
    LLM:  Gemini (google plugin)
    TTS:  ElevenLabs
    ```
20. Add conversation hooks: `on('agentSpeechStarted')`, `on('userSpeechCommitted')`, etc.
21. Implement graceful interruption handling (user speaks while agent is talking)
22. Add conversation logging / transcript saving

### Phase 6: Voice Cloning (1 hr)

23. Record voice samples through mixer (see Section 9 below)
24. Upload to ElevenLabs API, get voice ID
25. Update `.env` with `ELEVENLABS_VOICE_ID`
26. Test cloned voice in full pipeline

### Phase 7: Claude LLM Integration (Optional, 1-2 hr)

27. Investigate current state of `@livekit/agents-plugin-openai` Claude compatibility
28. If no native support: create custom LLM wrapper using `@anthropic-ai/sdk`
29. Implement LLM provider switcher (Gemini vs Claude via env var or runtime flag)

### Phase 8: Production Hardening (2 hr)

30. Add error handling and automatic reconnection
31. Implement rate limiting / cost guards
32. Add health monitoring and metrics
33. Set up local LiveKit server mode for room-based interactions
34. Create a simple web frontend for browser-based access (optional)

---

## 8. Core Agent Code Pattern

The main `src/agent.ts` will follow this structure:

```typescript
// Pseudocode -- NOT final implementation
import { WorkerOptions, defineAgent, cli } from '@livekit/agents';
import { VoicePipelineAgent } from '@livekit/agents/pipeline';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as elevenlabs from '@livekit/agents-plugin-elevenlabs';
import * as google from '@livekit/agents-plugin-google';
import * as silero from '@livekit/agents-plugin-silero';

export default defineAgent({
  entry: async (ctx) => {
    const agent = new VoicePipelineAgent({
      vad: new silero.VAD(),
      stt: new deepgram.STT({ model: 'nova-3', language: 'en' }),
      llm: new google.LLM({ model: 'gemini-2.0-flash' }),
      tts: new elevenlabs.TTS({
        voiceId: process.env.ELEVENLABS_VOICE_ID,
        model: 'eleven_turbo_v2_5',
      }),
    });

    // Set system prompt
    agent.llm.setSystemPrompt('You are a helpful voice assistant...');

    // Start the agent session
    await agent.start(ctx);
  },
});

cli.runApp(new WorkerOptions({ agent: module.exports.default }));
```

**Note:** The exact API may differ. Consult the reference at https://docs.livekit.io/reference/agents-js/ during implementation. The voice-pipeline-agent-node example repo is the canonical reference.

---

## 9. Voice Cloning with ElevenLabs

### Recording Setup

Use the mixer + USB Audio CODEC to capture high-quality voice samples:

```bash
# Record 1-2 minutes of clear speech via USB Audio CODEC
# Use ffmpeg to capture from the USB codec directly
ffmpeg -f avfoundation -i ":USB Audio CODEC" \
  -t 120 -ar 44100 -ac 1 \
  -acodec pcm_s16le \
  recordings/voice-sample-01.wav

# Verify recording quality
ffplay recordings/voice-sample-01.wav
```

### Recording Best Practices
- Record in a quiet room, no reverb or echo
- Speak naturally at a consistent volume
- Read varied content (conversation, narration, questions)
- 1-2 minutes total for Instant Voice Clone (IVC)
- Do NOT record more than 3 minutes (diminishing returns, can hurt quality)
- Keep gain staging clean on the mixer -- no clipping, -12dB to -6dB peaks

### Upload via API

```bash
# Using curl (or implement in scripts/clone-voice.ts)
curl -X POST "https://api.elevenlabs.io/v1/voices/add" \
  -H "xi-api-key: ${ELEVENLABS_API_KEY}" \
  -F "name=MyVoiceClone" \
  -F "description=Voice clone from mixer recording" \
  -F "files=@recordings/voice-sample-01.wav" \
  | jq '.voice_id'

# Save the returned voice_id to .env as ELEVENLABS_VOICE_ID
```

### Programmatic Clone Script (`scripts/clone-voice.ts`)

Will implement a script that:
1. Lists existing voice clones
2. Records audio via ffmpeg subprocess (captures from USB Audio CODEC)
3. Uploads to ElevenLabs Instant Voice Clone API (`POST /v1/voices/add`)
4. Returns and saves the `voice_id`
5. Optionally tests the clone with a sample phrase

### Professional Voice Clone (Future)
- Requires ElevenLabs Scale plan or higher
- Upload 1-3 hours of training audio
- Higher fidelity but slower turnaround
- Consider for production deployment

---

## 10. Testing Procedure

### Smoke Tests (Run After Each Phase)

| Test | Command | Expected |
|------|---------|----------|
| Audio devices visible | `npx tsx scripts/list-devices.ts` | USB Audio CODEC listed as input + output |
| VAD detects speech | Run agent, speak into mixer | Terminal shows speech start/end events |
| STT transcription | Run agent, speak a sentence | Transcribed text printed to terminal |
| LLM response | Run agent, ask a question | LLM response text printed to terminal |
| TTS playback | Run agent, ask a question | Hear spoken response through monitors |
| Full loop | Run agent, have a conversation | Natural back-and-forth dialogue |
| Interruption | Speak while agent is talking | Agent stops, processes new input |
| Voice clone | Run with cloned voice | Response sounds like cloned voice |

### Latency Benchmarks

Target end-to-end latency (user stops speaking -> agent starts speaking):

| Component | Target | Notes |
|-----------|--------|-------|
| VAD | <100ms | Local, Silero on CPU |
| STT (Deepgram Nova-3) | 200-400ms | Streaming, partial results |
| LLM (Gemini Flash) | 300-600ms | First token latency |
| TTS (ElevenLabs Turbo) | 200-400ms | Streaming, first chunk |
| **Total** | **~800ms - 1.5s** | Acceptable for conversation |

### Integration Test Checklist

- [ ] Agent starts without errors
- [ ] Audio input from USB Audio CODEC is captured
- [ ] VAD correctly identifies speech vs silence
- [ ] Deepgram transcribes accurately in real-time
- [ ] LLM generates contextually appropriate responses
- [ ] ElevenLabs produces natural-sounding speech
- [ ] Audio output plays through USB Audio CODEC
- [ ] Agent handles long silences gracefully
- [ ] Agent recovers from network errors (Deepgram/ElevenLabs)
- [ ] Agent handles overlapping speech (barge-in)
- [ ] Memory: conversation context maintained across turns
- [ ] Voice clone matches expected timbre and cadence

---

## 11. Cost Estimates

### Per-Minute Cost Breakdown (Active Conversation)

| Service | Rate | Est. per min | Notes |
|---------|------|-------------|-------|
| Deepgram Nova-3 | $0.0077/min | $0.0077 | Streaming STT, billed per second |
| Gemini 2.0 Flash | ~$0.10/1M input tokens | ~$0.001 | Varies by response length |
| ElevenLabs TTS | ~$0.30/1K chars | ~$0.045 | ~150 chars per response avg |
| LiveKit Cloud | Free tier / $0.02/min | $0.00-$0.02 | Free for 1K min/mo, local = free |
| **Total per minute** | | **~$0.05 - $0.07** | |

### Monthly Estimates (By Usage Level)

| Usage | Minutes/Month | Est. Monthly Cost |
|-------|---------------|-------------------|
| Light dev/testing | 60 min (1 hr) | ~$3-5 |
| Regular use | 300 min (5 hr) | ~$15-25 |
| Heavy use | 1,200 min (20 hr) | ~$60-100 |
| Production (8hr/day) | 10,000 min | ~$500-700 |

### API Plan Requirements

| Service | Minimum Plan | Cost | Included |
|---------|-------------|------|----------|
| Deepgram | Pay-as-you-go | Free $200 credit | ~26K minutes |
| ElevenLabs | Starter | $5/mo | 30K characters (~200 responses) |
| ElevenLabs | Creator (recommended) | $22/mo | 100K characters, voice cloning |
| Google AI (Gemini) | Free tier | $0 | 1.5M tokens/day |
| LiveKit Cloud | Free tier | $0 | 1K agent minutes/mo |

### Cost Optimization Tips
- Use Gemini Flash (not Pro) -- 10x cheaper, comparable quality for voice
- ElevenLabs Turbo v2.5 model uses fewer credits than standard models
- Deepgram bills per second, not per minute -- short utterances are cheap
- Run LiveKit locally during dev (free, no cloud costs)
- Set a monthly budget alert on each API dashboard

---

## 12. Key References

- LiveKit Agents Node.js Docs: https://docs.livekit.io/reference/agents-js/
- Voice Pipeline Agent Example: https://github.com/livekit-examples/voice-pipeline-agent-node
- Agent Starter Node: https://github.com/livekit-examples/agent-starter-node
- LiveKit Agents-JS Source: https://github.com/livekit/agents-js
- Deepgram Nova-3: https://deepgram.com/learn/introducing-nova-3-speech-to-text-api
- ElevenLabs Voice Cloning API: https://elevenlabs.io/docs/api-reference/voices/ivc/create
- ElevenLabs TTS Docs: https://elevenlabs.io/docs/overview/capabilities/text-to-speech
- LiveKit Local Server: https://docs.livekit.io/transport/self-hosting/local/
- LiveKit Console Mode: https://docs.livekit.io/agents/server/startup-modes/
- Silero VAD: https://docs.livekit.io/agents/logic/turns/vad/

---

## 13. Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| No `@livekit/agents-plugin-anthropic` for Node.js | Can't use Claude natively | Use Gemini (first-class support) or wrap Anthropic SDK manually |
| USB Audio CODEC sample rate mismatch | Audio artifacts | LiveKit handles resampling internally; verify with test |
| ElevenLabs latency spikes | Conversation feels sluggish | Use Turbo v2.5 model; consider Cartesia as backup TTS |
| Deepgram connection drops | STT stops working | Implement reconnection logic; monitor WebSocket health |
| Console mode audio device bugs | Can't select USB codec | Fall back to setting USB codec as system default via SwitchAudioSource |
| Node.js native module issues (@livekit/rtc-node) | Build failures | Ensure compatible Node.js version (>=20), use pre-built binaries |

---

## 14. Future Enhancements

- **Multi-language support** -- Deepgram Nova-3 supports 36+ languages
- **Function calling** -- Give the agent tools (web search, calendar, file ops)
- **Persistent memory** -- Store conversation history in SQLite/Firebase
- **Web UI** -- Next.js frontend connecting to LiveKit room for remote access
- **Phone integration** -- LiveKit SIP connector for PSTN/VoIP calls
- **Multi-voice** -- Different ElevenLabs voices for different personas
- **Local LLM fallback** -- Ollama for offline operation
- **Recording & playback** -- Save full sessions for review/training
