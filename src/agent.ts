import { defineAgent, WorkerOptions, type JobProcess, voice, cli } from '@livekit/agents';
import * as deepgram from '@livekit/agents-plugin-deepgram';
import * as elevenlabs from '@livekit/agents-plugin-elevenlabs';
import * as google from '@livekit/agents-plugin-google';
import * as silero from '@livekit/agents-plugin-silero';
import { config } from 'dotenv';
import { SYSTEM_PROMPT } from './prompts/system.js';

config();

export default defineAgent({
  prewarm: async (proc: JobProcess) => {
    proc.userData.vad = await silero.VAD.load();
  },
  entry: async (ctx) => {
    await ctx.waitForParticipant();

    const agent = new voice.Agent({
      instructions: SYSTEM_PROMPT,
    });

    const session = new voice.AgentSession({
      stt: new deepgram.STT({ model: 'nova-3', language: 'en' }),
      llm: new google.LLM({ model: 'gemini-2.0-flash' }),
      tts: new elevenlabs.TTS({
        voiceId: process.env.ELEVENLABS_VOICE_ID || 'rachel',
        modelID: 'eleven_turbo_v2_5',
      }),
      vad: ctx.proc.userData.vad as silero.VAD,
    });
    session.on(voice.AgentSessionEventTypes.UserInputTranscribed, (ev) => {
      if (ev.isFinal) console.log(`[User]  ${ev.transcript}`);
    });
    session.on(voice.AgentSessionEventTypes.AgentStateChanged, (ev) => {
      console.log(`[Agent] state: ${ev.newState}`);
    });

    await session.start({ agent, room: ctx.room });
  },
});

cli.runApp(new WorkerOptions({ agent: module.exports.default }));
