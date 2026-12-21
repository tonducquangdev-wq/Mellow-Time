// Web Audio is unlocked on the same click that starts the timer or previews the cue.
export function createCompletionAudio() {
  let context: AudioContext | null = null;
  async function prepare() {
    if (context === null) {
      const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) throw new Error('Web Audio unavailable');
      context = new Audio();
    }
    const current = context;
    if (current.state !== 'running') await current.resume();
    return current;
  }
  return {
    prepare,
    async play() {
      const current = await prepare();
      if (current !== context || current.state !== 'running') return;
      const start = current.currentTime + 0.01;
      for (const [offset, hz, volume] of [[0, 659.25, 0.13], [0.19, 880, 0.12]]) {
        const oscillator = current.createOscillator();
        const gain = current.createGain();
        const at = start + offset;
        oscillator.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(volume, at + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.56);
        oscillator.connect(gain).connect(current.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(at);
        oscillator.stop(at + 0.57);
      }
    },
    dispose() {
      const current = context;
      context = null;
      if (current && current.state !== 'closed') void current.close().catch(() => {});
    },
  };
}
