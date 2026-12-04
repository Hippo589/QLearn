// Project-authored, synthesised cues; no recordings or external assets.
// Sound begins only after the learner explicitly enables it.
export function createKitchenAudio() {
  let context;
  let enabled = false;
  const active = new Set();

  function stop() {
    for (const node of active) {
      try { node.stop(); } catch { /* The short cue may have ended already. */ }
      node.disconnect();
    }
    active.clear();
  }

  async function setEnabled(value) {
    if (!value) {
      enabled = false;
      stop();
      return false;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context ||= new AudioContext();
      await context.resume();
      enabled = context.state === 'running';
    } catch {
      enabled = false;
    }
    return enabled;
  }

  function play(previous, next) {
    stop();
    if (!enabled || context?.state !== 'running') return;
    const start = context.currentTime;
    const duration = next.step <= 3 ? 0.75 : previous.step === 5 ? 0.32 : 0.45;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    gain.connect(context.destination);
    let source;
    if (next.step <= 5 || previous.step === 5) {
      const length = Math.ceil(context.sampleRate * duration);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const samples = buffer.getChannelData(0);
      let seed = 729;
      for (let i = 0; i < length; i++) {
        seed = (seed * 16807) % 2147483647;
        samples[i] = (seed / 2147483647 * 2 - 1) * (0.65 + 0.35 * Math.sin(i / 1000));
      }
      source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = next.step === 1 ? 2800 : next.step === 3 ? 1800 : 600;
      source.connect(filter);
      filter.connect(gain);
      source.onended = () => { active.delete(source); source.disconnect(); filter.disconnect(); gain.disconnect(); };
    } else {
      source = context.createOscillator();
      source.type = 'sine';
      source.frequency.setValueAtTime(next.step === 9 ? 280 : 170, start);
      source.frequency.exponentialRampToValueAtTime(90, start + duration);
      source.connect(gain);
      source.onended = () => { active.delete(source); source.disconnect(); gain.disconnect(); };
    }
    active.add(source);
    source.start(start);
    source.stop(start + duration);
  }

  return { get enabled() { return enabled; }, setEnabled, play, stop };
}
