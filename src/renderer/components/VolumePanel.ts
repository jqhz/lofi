import type { MusicEngine } from '../audio/MusicEngine';
import type { SoundEngine } from '../audio/SoundEngine';

export class VolumePanel {
  private panel: HTMLElement;
  private btn: HTMLElement;
  private open = false;
  private musicEngine: MusicEngine;
  private soundEngine: SoundEngine;
  private onPersist: (musicVolume: number, soundscapeVolume: number, muted: boolean) => void;

  constructor(
    parent: HTMLElement,
    musicEngine: MusicEngine,
    soundEngine: SoundEngine,
    onPersist: (musicVolume: number, soundscapeVolume: number, muted: boolean) => void,
  ) {
    this.musicEngine = musicEngine;
    this.soundEngine = soundEngine;
    this.onPersist = onPersist;

    this.btn = document.createElement('button');
    this.btn.className = 'icon-btn volume-btn';
    this.btn.setAttribute('aria-label', 'Volume');
    this.btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
      </svg>
    `;
    parent.appendChild(this.btn);

    this.panel = document.createElement('div');
    this.panel.className = 'volume-panel popover hidden';
    this.panel.innerHTML = `
      <div class="volume-row">
        <label>Music</label>
        <input type="range" class="volume-slider" data-target="music" min="0" max="100" />
      </div>
      <div class="volume-row">
        <label>Soundscapes</label>
        <input type="range" class="volume-slider" data-target="soundscape" min="0" max="100" />
      </div>
      <div class="volume-row mute-row">
        <label>Mute All</label>
        <button class="toggle-btn" data-target="mute">Off</button>
      </div>
    `;
    parent.appendChild(this.panel);

    this.btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    document.addEventListener('click', () => {
      if (this.open) this.close();
    });

    this.panel.addEventListener('click', (e) => e.stopPropagation());

    const musicSlider = this.panel.querySelector(
      '[data-target="music"]',
    ) as HTMLInputElement;
    const soundSlider = this.panel.querySelector(
      '[data-target="soundscape"]',
    ) as HTMLInputElement;
    const muteBtn = this.panel.querySelector(
      '[data-target="mute"]',
    ) as HTMLButtonElement;

    const persist = () => {
      const muted = muteBtn.classList.contains('active');
      this.onPersist(Number(musicSlider.value), Number(soundSlider.value), muted);
    };

    musicSlider.addEventListener('input', () => {
      this.musicEngine.setVolume(Number(musicSlider.value));
      persist();
    });

    soundSlider.addEventListener('input', () => {
      this.soundEngine.setMasterVolume(Number(soundSlider.value));
      persist();
    });

    muteBtn.addEventListener('click', () => {
      const isMuted = muteBtn.classList.toggle('active');
      muteBtn.textContent = isMuted ? 'On' : 'Off';
      this.musicEngine.setMuted(isMuted);
      this.soundEngine.setMuted(isMuted);
      persist();
    });
  }

  setValues(musicVolume: number, soundscapeVolume: number, muted: boolean): void {
    const musicSlider = this.panel.querySelector(
      '[data-target="music"]',
    ) as HTMLInputElement;
    const soundSlider = this.panel.querySelector(
      '[data-target="soundscape"]',
    ) as HTMLInputElement;
    const muteBtn = this.panel.querySelector(
      '[data-target="mute"]',
    ) as HTMLButtonElement;

    musicSlider.value = String(musicVolume);
    soundSlider.value = String(soundscapeVolume);
    muteBtn.classList.toggle('active', muted);
    muteBtn.textContent = muted ? 'On' : 'Off';
  }

  private toggle(): void {
    this.open = !this.open;
    this.panel.classList.toggle('hidden', !this.open);
  }

  private close(): void {
    this.open = false;
    this.panel.classList.add('hidden');
  }
}
