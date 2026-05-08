import { Audio } from "expo-av";

type StopCallback = () => void;

let activeSound: Audio.Sound | null = null;
let activeStopCb: StopCallback | null = null;

export const audioManager = {
  async play(
    uri: string,
    opts?: { onFinish?: () => void; onStop?: () => void }
  ): Promise<Audio.Sound> {
    await audioManager.stopAll();

    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true }
    );

    activeSound = sound;
    activeStopCb = opts?.onStop ?? null;

    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        activeSound = null;
        activeStopCb = null;
        opts?.onFinish?.();
      }
    });

    return sound;
  },

  async stopAll() {
    if (activeSound) {
      const s = activeSound;
      const cb = activeStopCb;
      activeSound = null;
      activeStopCb = null;
      try {
        await s.stopAsync();
        await s.unloadAsync();
      } catch {}
      cb?.();
    }
  },

  isPlaying(): boolean {
    return activeSound !== null;
  },
};
