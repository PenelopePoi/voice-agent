/**
 * List available audio input/output devices.
 * Run with: npx tsx scripts/list-devices.ts
 */

import { RtcNode } from '@livekit/rtc-node';

async function main() {
  console.log('Enumerating audio devices...\n');

  const devices = await RtcNode.getAudioDevices();

  const inputs = devices.filter((d: any) => d.kind === 'audioinput');
  const outputs = devices.filter((d: any) => d.kind === 'audiooutput');

  console.log('=== INPUT DEVICES ===');
  if (inputs.length === 0) {
    console.log('  (none found)');
  } else {
    for (const d of inputs) {
      console.log(`  [${d.deviceId}] ${d.label}`);
    }
  }

  console.log('\n=== OUTPUT DEVICES ===');
  if (outputs.length === 0) {
    console.log('  (none found)');
  } else {
    for (const d of outputs) {
      console.log(`  [${d.deviceId}] ${d.label}`);
    }
  }

  console.log(`\nTotal: ${inputs.length} input(s), ${outputs.length} output(s)`);
}

main().catch((err) => {
  console.error('Failed to enumerate devices:', err);
  process.exit(1);
});
