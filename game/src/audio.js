// Every sound is synthesised with WebAudio: no audio files, nothing to download.
// A tiny drum loop keeps time on the title screen; hits, blocks and KOs get their own voice.
export function createAudio() {
  let ctx = null;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, low) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') void ac.resume();
    },
    hit(heavy) {
      if (heavy) { noise(0.12, 0.5, 900); tone(160, 0.12, 'square', 0.25, 0, 60); }
      else { noise(0.07, 0.35, 1400); tone(220, 0.07, 'square', 0.18, 0, 90); }
    },
    block() {
      tone(520, 0.06, 'triangle', 0.2, 0, 340);
      noise(0.05, 0.2, 2400);
    },
    jump() {
      tone(300, 0.12, 'sine', 0.12, 0, 620);
    },
    special() {
      tone(180, 0.3, 'sawtooth', 0.2, 0, 900);
      noise(0.25, 0.2, 1800);
    },
    ko() {
      tone(392, 0.5, 'square', 0.22, 0, 98);
      tone(523, 0.5, 'square', 0.18, 0.08, 131);
      noise(0.4, 0.4, 700);
    },
    round() {
      tone(523, 0.12, 'square', 0.2);
      tone(659, 0.12, 'square', 0.2, 0.12);
      tone(784, 0.2, 'square', 0.22, 0.24);
    },
    startMusic() {
      if (musicTimer || !ensure()) return;
      const bass = [110, 0, 110, 0, 131, 0, 98, 0, 110, 0, 110, 0, 147, 131, 110, 98];
      musicTimer = window.setInterval(() => {
        const note = bass[step % bass.length];
        step += 1;
        if (note) tone(note, 0.22, 'triangle', 0.07);
        if (step % 4 === 0) noise(0.05, 0.06, 3000);
      }, 190);
    },
    stopMusic() {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = null;
    },
  };
}
