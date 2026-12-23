#!/usr/bin/env node
/**
 * Places a KrakenTalk call from the command line, optionally playing an audio file to the callee as
 * if it were the microphone. The call ends when the file does. Needs ffmpeg on the PATH for --audio.
 */

const {Buffer} = require('buffer');
const {spawnSync} = require('child_process');
const {randomUUID} = require('crypto');
const {parseArgs} = require('util');

const WebSocket = require('ws');

const USAGE = 'Usage: node krakentalk_caller.js <server_url> <token> <callee_id> [--audio <file>]';

// Must match the app's AudioCodec: 16-bit little-endian mono PCM after a UInt32 sample count.
const SAMPLE_RATE = 16000;
const PACKET_MS = 100;
const PACKET_BYTES = ((SAMPLE_RATE * PACKET_MS) / 1000) * 2;
const RING_TIMEOUT_MS = 60000;

const {values, positionals} = parseArgs({
  options: {audio: {type: 'string'}},
  allowPositionals: true,
});

if (positionals.length !== 3) {
  console.error(USAGE);
  process.exit(1);
}

const [serverUrl, token, calleeID] = positionals;

/** Decodes any audio file ffmpeg understands into the PCM the app plays. Exits if it can't. */
function decodeAudio(file) {
  const result = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-ar', String(SAMPLE_RATE), 'pipe:1'],
    {maxBuffer: 1024 * 1024 * 1024},
  );
  if (result.error || result.status !== 0) {
    console.error(`Could not decode ${file}: ${result.error?.message || result.stderr.toString()}`);
    process.exit(1);
  }
  return result.stdout;
}

/** Wraps PCM bytes in the app's audio packet format. */
function encodePacket(pcm) {
  const header = Buffer.alloc(4);
  header.writeUInt32LE(pcm.length / 2, 0);
  return Buffer.concat([header, pcm]);
}

/**
 * Sends the PCM in real time, then calls onDone. Each packet is timed from the start of the stream so
 * timer lateness doesn't accumulate.
 */
function streamAudio(socket, pcm, onDone) {
  const startTime = Date.now();
  let offset = 0;
  let count = 0;
  const sendNext = () => {
    if (socket.readyState !== WebSocket.OPEN) {
      return;
    }
    if (offset >= pcm.length) {
      onDone();
      return;
    }
    socket.send(encodePacket(pcm.subarray(offset, offset + PACKET_BYTES)));
    offset += PACKET_BYTES;
    count += 1;
    setTimeout(sendNext, startTime + count * PACKET_MS - Date.now());
  };
  sendNext();
}

/** Returns the start time if this is the server's "call answered" message, rather than audio. */
function parseCallStart(data) {
  try {
    return JSON.parse(data.toString()).phonecallStartTime;
  } catch {
    return undefined;
  }
}

// Decode before ringing so a bad file doesn't leave the callee with a silent call.
const pcm = values.audio ? decodeAudio(values.audio) : undefined;
if (pcm) {
  console.log(`Loaded ${(pcm.length / 2 / SAMPLE_RATE).toFixed(1)}s of audio from ${values.audio}`);
}

const baseUrl = serverUrl.replace(/^http/, 'ws').replace(/\/+$/, '');
const wsUrl = `${baseUrl}/api/v3/phone/socket/initiate/${randomUUID()}/to/${calleeID}`;
console.log(`Calling: ${wsUrl}`);

const socket = new WebSocket(wsUrl, {headers: {authorization: `Bearer ${token}`}});
let ringTimeout;
let connected = false;

socket.on('open', () => {
  console.log('Ringing...');
  ringTimeout = setTimeout(() => {
    console.log('No answer');
    socket.close();
  }, RING_TIMEOUT_MS);
});

socket.on('message', data => {
  if (connected || !parseCallStart(data)) {
    // The callee's microphone audio. Nothing here plays it.
    return;
  }
  connected = true;
  clearTimeout(ringTimeout);
  console.log('Call connected');
  if (pcm) {
    streamAudio(socket, pcm, () => {
      console.log('Audio finished, hanging up');
      socket.close();
    });
  }
});

socket.on('unexpected-response', (request, response) => {
  let body = '';
  response.on('data', chunk => (body += chunk));
  response.on('end', () => {
    console.error(`Server refused the call: ${response.statusCode} ${body}`);
    process.exit(1);
  });
});

socket.on('error', error => {
  console.error(`Socket error: ${error.message}`);
});

socket.on('close', code => {
  clearTimeout(ringTimeout);
  console.log(`Call ended (${code})`);
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('Hanging up');
  socket.close();
});
