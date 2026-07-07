import './styles/main.css';
import type { Mood, Scene, SoundscapeDef, Track } from '../shared/types';
import { MusicEngine } from './audio/MusicEngine';
import { SoundEngine } from './audio/SoundEngine';
import { ScenePicker } from './components/ScenePicker';
import { MusicPlayer } from './components/MusicPlayer';
import { SoundscapePanel } from './components/Soundscape';
import { VolumePanel } from './components/VolumePanel';
import { MoodSelector } from './components/MoodSelector';

const SCENE_FALLBACKS: Record<string, string> = {
  'coffee-shop': 'linear-gradient(160deg, #3d2914, #8b6914)',
  'rainy-window': 'linear-gradient(160deg, #2c3e50, #5d6d7e)',
  treehouse: 'linear-gradient(160deg, #1a3c1a, #4a7c4a)',
  beachhouse: 'linear-gradient(160deg, #c9a227, #87ceeb)',
  'night-desk': 'linear-gradient(160deg, #0d1117, #1a1f35)',
};

const SCENES: Scene[] = [
  {
    id: 'coffee-shop',
    name: 'Coffee Shop',
    background: 'coffee-shop.jpg',
    recommendedSoundscapes: ['cafe-chatter', 'rain'],
    animation: 'fade',
  },
  {
    id: 'rainy-window',
    name: 'Rainy Window',
    background: 'rainy-window.jpg',
    recommendedSoundscapes: ['rain', 'fan'],
    animation: 'pan',
  },
  {
    id: 'treehouse',
    name: 'Treehouse',
    background: 'treehouse.jpg',
    recommendedSoundscapes: ['rain', 'fireplace'],
    animation: 'pan',
  },
  {
    id: 'beachhouse',
    name: 'Beach House',
    background: 'beachhouse.jpg',
    recommendedSoundscapes: ['waves'],
    animation: 'fade',
  },
  {
    id: 'night-desk',
    name: 'Night Desk',
    background: 'night-desk.jpg',
    recommendedSoundscapes: ['fan', 'rain'],
    animation: 'none',
  },
];

const SOUNDSCAPES: SoundscapeDef[] = [
  { id: 'rain', label: 'Rain', icon: '🌧', file: 'rain.mp3' },
  { id: 'cafe-chatter', label: 'Café', icon: '☕', file: 'cafe-chatter.mp3' },
  { id: 'fireplace', label: 'Fireplace', icon: '🔥', file: 'fireplace.mp3' },
  { id: 'fan', label: 'Fan', icon: '🌀', file: 'fan.mp3' },
  { id: 'waves', label: 'Waves', icon: '🌊', file: 'waves.mp3' },
];

const HIDE_DELAY_MS = 3000;

async function loadTracks(): Promise<Track[]> {
  const response = await fetch(window.lofi.getAssetUrl('music/tracks.json'));
  return response.json() as Promise<Track[]>;
}

class LofiApp {
  private musicEngine = new MusicEngine();
  private soundEngine = new SoundEngine();
  private sceneCurrent: HTMLElement;
  private sceneNext: HTMLElement;
  private controlsOverlay: HTMLElement;
  private scenePicker: ScenePicker | null = null;
  private musicPlayer: MusicPlayer | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.sceneCurrent = document.querySelector('.scene-current') as HTMLElement;
    this.sceneNext = document.querySelector('.scene-next') as HTMLElement;
    this.controlsOverlay = document.querySelector('.controls-overlay') as HTMLElement;
  }

  async init(): Promise<void> {
    const [
      activeScene,
      activeMood,
      musicVolume,
      soundscapeMasterVolume,
      soundscapeVolumes,
      activeSoundscapes,
      muted,
    ] = await Promise.all([
      window.lofi.getStore('activeScene'),
      window.lofi.getStore('activeMood'),
      window.lofi.getStore('musicVolume'),
      window.lofi.getStore('soundscapeMasterVolume'),
      window.lofi.getStore('soundscapeVolumes'),
      window.lofi.getStore('activeSoundscapes'),
      window.lofi.getStore('muted'),
    ]);

    const tracks = await loadTracks();
    await this.musicEngine.loadTracks(tracks);
    this.musicEngine.setVolume(musicVolume);
    this.musicEngine.setMuted(muted);

    this.soundEngine.loadDefinitions(SOUNDSCAPES);
    this.soundEngine.setMasterVolume(soundscapeMasterVolume);
    this.soundEngine.setMuted(muted);
    for (const [id, vol] of Object.entries(soundscapeVolumes)) {
      this.soundEngine.setIndividualVolume(id, vol);
    }
    this.soundEngine.restoreActive(activeSoundscapes);

    this.musicEngine.setMood(activeMood as Mood);

    const scene = SCENES.find((s) => s.id === activeScene) ?? SCENES[0];
    this.setSceneBackground(this.sceneCurrent, scene);
    this.sceneCurrent.classList.add(`anim-${scene.animation}`);

    const pickerSlot = document.querySelector('.scene-picker-slot') as HTMLElement;
    this.scenePicker = new ScenePicker(pickerSlot, SCENES, (selected) => {
      this.transitionScene(selected);
      void window.lofi.setStore('activeScene', selected.id);
    });
    this.scenePicker.setActive(scene.id);

    const bottomLeft = document.querySelector('.bottom-left') as HTMLElement;
    const bottomCenter = document.querySelector('.bottom-center') as HTMLElement;
    const bottomRight = document.querySelector('.bottom-right') as HTMLElement;

    new MoodSelector(bottomLeft, this.musicEngine, (mood) => {
      void window.lofi.setStore('activeMood', mood);
    }).setActive(activeMood as Mood);

    this.musicPlayer = new MusicPlayer(bottomCenter, this.musicEngine);

    new SoundscapePanel(bottomRight, SOUNDSCAPES, this.soundEngine, () => {
      void this.persistSoundscapes();
    });

    const volumePanel = new VolumePanel(
      bottomRight,
      this.musicEngine,
      this.soundEngine,
      (musicVol, soundVol, muted) => void this.persistVolumes(musicVol, soundVol, muted),
    );
    volumePanel.setValues(musicVolume, soundscapeMasterVolume, muted);

    this.setupAutoHide();
    this.setupMediaShortcut();

    this.musicEngine.play();
    this.musicPlayer.updatePlayState();
  }

  private applySceneLayer(el: HTMLElement, scene: Scene): void {
    const fallback = SCENE_FALLBACKS[scene.id] ?? '#0a0a0a';
    el.style.background = fallback;
    el.style.backgroundImage = `url("${window.lofi.getAssetUrl(`scenes/${scene.background}`)}")`;
    el.style.backgroundSize = 'cover';
    el.style.backgroundPosition = 'center';
  }

  private transitionScene(scene: Scene): void {
    this.applySceneLayer(this.sceneNext, scene);
    this.sceneNext.className = `scene-layer scene-next anim-${scene.animation}`;

    requestAnimationFrame(() => {
      this.sceneNext.style.opacity = '1';
    });

    setTimeout(() => {
      this.applySceneLayer(this.sceneCurrent, scene);
      this.sceneCurrent.className = `scene-layer scene-current anim-${scene.animation}`;
      this.sceneNext.style.opacity = '0';
      this.sceneNext.className = 'scene-layer scene-next';
    }, 800);
  }

  private setSceneBackground(el: HTMLElement, scene: Scene): void {
    this.applySceneLayer(el, scene);
  }

  private setupAutoHide(): void {
    const show = () => {
      this.controlsOverlay.classList.remove('hidden');
      if (this.hideTimer) clearTimeout(this.hideTimer);
      this.hideTimer = setTimeout(() => {
        this.controlsOverlay.classList.add('hidden');
      }, HIDE_DELAY_MS);
    };

    document.addEventListener('mousemove', show);
    show();
  }

  private setupMediaShortcut(): void {
    window.lofi.onMediaPlayPause(() => {
      this.musicEngine.toggle();
      this.musicPlayer?.updatePlayState();
    });
  }

  private async persistSoundscapes(): Promise<void> {
    await window.lofi.setStore('activeSoundscapes', this.soundEngine.getActiveIds());
    await window.lofi.setStore('soundscapeVolumes', this.soundEngine.getVolumeMap());
  }

  private async persistVolumes(musicVolume: number, soundscapeVolume: number, muted: boolean): Promise<void> {
    await window.lofi.setStore('musicVolume', musicVolume);
    await window.lofi.setStore('soundscapeMasterVolume', soundscapeVolume);
    await window.lofi.setStore('muted', muted);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new LofiApp();
  void app.init();
});
