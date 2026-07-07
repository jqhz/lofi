export type Mood = 'chill' | 'focus' | 'sleep';

export interface Scene {
  id: string;
  name: string;
  background: string;
  recommendedSoundscapes: string[];
  animation: 'pan' | 'fade' | 'none';
}

export interface Track {
  file: string;
  title: string;
  artist: string;
  mood: Mood;
}

export interface SoundscapeDef {
  id: string;
  label: string;
  icon: string;
  file: string;
}

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AppPreferences {
  activeScene: string;
  activeMood: Mood;
  musicVolume: number;
  soundscapeMasterVolume: number;
  soundscapeVolumes: Record<string, number>;
  activeSoundscapes: string[];
  muted: boolean;
  windowBounds?: WindowBounds;
}

export type StoreKey = {
  activeScene: string;
  activeMood: Mood;
  musicVolume: number;
  soundscapeMasterVolume: number;
  soundscapeVolumes: Record<string, number>;
  activeSoundscapes: string[];
  muted: boolean;
  windowBounds?: WindowBounds;
};

export interface LofiAPI {
  getStore: <K extends keyof StoreKey>(key: K) => Promise<StoreKey[K]>;
  setStore: <K extends keyof StoreKey>(key: K, value: StoreKey[K]) => Promise<void>;
  getAssetUrl: (relativePath: string) => string;
  onMediaPlayPause: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    lofi: LofiAPI;
  }
}
