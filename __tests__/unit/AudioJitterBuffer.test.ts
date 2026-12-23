import {AudioJitterBuffer} from '#src/Libraries/Audio/AudioJitterBuffer';

// The logger writes to the device's filesystem, which Jest doesn't have.
jest.mock('#src/Libraries/Logger', () => ({createLogger: () => ({debug: jest.fn(), warn: jest.fn()})}));

/** A 100ms packet at 16kHz, tagged so tests can tell packets apart. */
const packet = (id: number) => new Int16Array(1600).fill(id);

/** Runs the 20ms playback loop over [from, to) and returns what was released, with when. */
const play = (buffer: AudioJitterBuffer, from: number, to: number) => {
  const released: {id: number; at: number}[] = [];
  for (let now = from; now < to; now += 20) {
    const samples = buffer.dequeue(now);
    if (samples) {
      released.push({id: samples[0], at: now});
    }
  }
  return released;
};

const ids = (released: {id: number}[]) => released.map(r => r.id);

describe('AudioJitterBuffer', () => {
  it('waits for a cushion before starting', () => {
    const buffer = new AudioJitterBuffer();
    buffer.enqueue(packet(1));
    expect(buffer.dequeue(0)).toBeNull();
    buffer.enqueue(packet(2));
    expect(buffer.dequeue(100)).not.toBeNull();
  });

  it('releases packets at the rate they play', () => {
    const buffer = new AudioJitterBuffer();
    [1, 2, 3].forEach(id => buffer.enqueue(packet(id)));
    expect(play(buffer, 0, 300)).toEqual([
      {id: 1, at: 0},
      {id: 2, at: 40},
      {id: 3, at: 140},
    ]);
  });

  it('plays everything it holds through a late packet', () => {
    const buffer = new AudioJitterBuffer();
    buffer.enqueue(packet(1));
    buffer.enqueue(packet(2));
    expect(ids(play(buffer, 0, 200))).toEqual([1, 2]);
  });

  it('builds the cushion again after running dry', () => {
    const buffer = new AudioJitterBuffer();
    buffer.enqueue(packet(1));
    buffer.enqueue(packet(2));
    play(buffer, 0, 400);
    buffer.enqueue(packet(3));
    expect(play(buffer, 400, 500)).toEqual([]);
    buffer.enqueue(packet(4));
    expect(ids(play(buffer, 500, 700))).toEqual([3, 4]);
  });

  it('drops the oldest audio when a burst arrives after a stall', () => {
    const buffer = new AudioJitterBuffer();
    for (let id = 1; id <= 20; id++) {
      buffer.enqueue(packet(id));
    }
    expect(ids(play(buffer, 0, 1000))).toEqual([15, 16, 17, 18, 19, 20]);
  });

  it('starts over when cleared', () => {
    const buffer = new AudioJitterBuffer();
    buffer.enqueue(packet(1));
    buffer.enqueue(packet(2));
    play(buffer, 0, 40);
    buffer.clear();
    buffer.enqueue(packet(3));
    expect(buffer.dequeue(1000)).toBeNull();
  });
});
