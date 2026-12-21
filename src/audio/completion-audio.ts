import { createAudioPlayer } from 'expo-audio';

const source: number = require('@/assets/audio/complete.wav');

export function createCompletionAudio() {
  let player: ReturnType<typeof createAudioPlayer> | null = null;
  function getPlayer() {
    if (player === null) {
      player = createAudioPlayer(source);
      player.volume = 0.65;
    }
    return player;
  }
  return {
    async prepare() { getPlayer(); },
    async play() {
      const current = getPlayer();
      if (current.currentTime > 0) await current.seekTo(0);
      if (player === current) current.play();
    },
    dispose() {
      const current = player;
      player = null;
      current?.remove();
    },
  };
}
