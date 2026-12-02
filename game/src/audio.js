// Synthesised sound: no audio files, everything is an oscillator through WebAudio, built on
// the first user gesture (browsers block audio before one). A tiny bass arpeggio keeps a beat
// while playing; every effect is a short envelope so nothing lingers.

const NOTES = [110, 130.81, 98, 146.83];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let beat = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      /* audio is decoration; a failure never stops the game */
    }
  }

  function noise(dur, vol, low) {
    if (!ensure() || muted) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = low || 900;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch {
      /* ignore */
    }
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 12) * 32;
      tone(base, 0.09, 'sine', 0.35);
      tone(base * 1.5, 0.12, 'sine', 0.2);
    },
    gold() {
      tone(880, 0.1, 'triangle', 0.3);
      tone(1318, 0.16, 'triangle', 0.25);
      tone(1760, 0.2, 'sine', 0.18);
    },
    fire() {
      tone(720, 0.08, 'square', 0.12, 240);
    },
    mineDown() {
      noise(0.25, 0.4, 700);
      tone(180, 0.22, 'sawtooth', 0.25, 50);
    },
    hit() {
      noise(0.5, 0.55, 500);
      tone(120, 0.4, 'sawtooth', 0.35, 38);
    },
    power() {
      tone(660, 0.1, 'triangle', 0.3);
      tone(990, 0.18, 'triangle', 0.25);
    },
    waveClear() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'triangle', 0.28), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.28, 'triangle', 0.28), i * 170);
      });
    },
    /** One quiet bass step per call; the loop calls it on the beat while playing. */
    musicStep() {
      if (!ensure() || muted) return;
      musicTimer += 1;
      if (musicTimer % 2 !== 0) return;
      const freq = NOTES[beat % NOTES.length];
      beat += 1;
      tone(freq, 0.22, 'triangle', 0.1);
    },
  };
}
