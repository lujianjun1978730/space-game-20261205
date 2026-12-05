// WebAudio blips only: no sound files, nothing fetched. Every call is guarded,
// so a browser with audio off (or a headless one taking screenshots) never breaks
// the game.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function blip(frequency, duration, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      // A suspended context (no gesture yet) stays silent rather than throwing.
      if (ctx) ctx.resume().catch(() => {});
      return;
    }
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: never let it stop the game.
    }
  }

  return {
    scan() { blip(880, 0.12, 'sine', 0.06); },
    survey() { blip(523, 0.18, 'sine', 0.08); blip(784, 0.28, 'sine', 0.08); },
    dock() { blip(330, 0.15, 'triangle', 0.08, 220); },
    hit() { blip(140, 0.2, 'square', 0.07, 70); },
    over() { blip(220, 0.6, 'sawtooth', 0.06, 55); },
    complete() { blip(523, 0.2, 'sine', 0.08); blip(659, 0.2, 'sine', 0.08); blip(784, 0.4, 'sine', 0.08); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
