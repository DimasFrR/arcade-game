// Synthesised sound only: a tiny WebAudio engine, no audio files. A bass pulse loops
// under play; laser, explosion, pickup and fanfare are short oscillator/noise bursts.
// Everything is created lazily on the first user gesture, so autoplay rules never block it.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let beat = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noise(dur, vol, low) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  function bassBeat() {
    if (!ctx || muted) return;
    const notes = [55, 55, 65.41, 49];
    tone(notes[beat % notes.length], 0.22, 'sawtooth', 0.10);
    tone(notes[beat % notes.length] * 2, 0.12, 'square', 0.04);
    beat += 1;
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    startMusic() {
      if (!ensure() || musicTimer !== null) return;
      musicTimer = window.setInterval(bassBeat, 300);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    laser() {
      tone(880, 0.09, 'square', 0.08, 220);
    },
    explosion() {
      noise(0.35, 0.5, 900);
      tone(120, 0.3, 'sawtooth', 0.2, 40);
    },
    hit() {
      noise(0.25, 0.4, 1400);
      tone(220, 0.25, 'sawtooth', 0.18, 60);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.16);
      window.setTimeout(() => tone(990, 0.12, 'sine', 0.16), 70);
    },
    wave() {
      tone(523, 0.12, 'square', 0.12);
      window.setTimeout(() => tone(659, 0.12, 'square', 0.12), 110);
      window.setTimeout(() => tone(784, 0.22, 'square', 0.14), 220);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.32;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
