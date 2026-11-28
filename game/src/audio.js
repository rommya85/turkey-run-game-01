// Sound with no files: every effect is a short WebAudio synthesis (oscillator blips and
// filtered noise), so the game plays offline and the entry ships no audio assets. The
// context is created on the first user gesture, which is also when the browser allows it.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context !== null) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
    return context;
  }

  function tone(frequency, duration, type, slideTo, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.9, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(duration, lowpass) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.7, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call from a user gesture so the browser unlocks sound. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'square', 620);
    },
    land() {
      noise(0.07, 500);
    },
    pickup() {
      tone(880, 0.09, 'sine', 1320);
      tone(1320, 0.12, 'sine', 1760, 0.07);
    },
    feather() {
      tone(660, 0.1, 'triangle', 990);
      tone(990, 0.1, 'triangle', 1320, 0.08);
      tone(1320, 0.16, 'triangle', 1980, 0.16);
    },
    pie() {
      tone(523, 0.12, 'sine');
      tone(659, 0.12, 'sine', null, 0.1);
      tone(784, 0.2, 'sine', null, 0.2);
    },
    hit() {
      tone(140, 0.25, 'sawtooth', 60);
      noise(0.2, 900);
    },
    caught() {
      tone(392, 0.18, 'sawtooth', 330);
      tone(330, 0.18, 'sawtooth', 262, 0.16);
      tone(262, 0.4, 'sawtooth', 131, 0.32);
    },
    win() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((note, index) => tone(note, 0.22, 'triangle', null, index * 0.12));
    },
    stage() {
      tone(784, 0.1, 'triangle');
      tone(1047, 0.18, 'triangle', null, 0.09);
    },
    /** The final chase's heartbeat: two low thumps, called about twice a second. */
    heartbeat() {
      tone(72, 0.12, 'sine');
      tone(58, 0.16, 'sine', null, 0.16);
    },
    click() {
      tone(1200, 0.05, 'sine');
    },
  };
}
