import type { Track } from '../../shared/types';
import type { MusicEngine } from '../audio/MusicEngine';

export class MusicPlayer {
  private container: HTMLElement;
  private titleEl: HTMLElement;
  private engine: MusicEngine;

  constructor(parent: HTMLElement, engine: MusicEngine) {
    this.engine = engine;
    this.container = document.createElement('div');
    this.container.className = 'music-player';
    this.container.innerHTML = `
      <button class="control-btn" data-action="prev" aria-label="Previous track">
        <svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M6 6h2v12H6V6zm3.5 6 8.5 6V6l-8.5 6z"/></svg>
      </button>
      <button class="control-btn play-btn" data-action="play" aria-label="Play/Pause">
        <svg class="icon-play" viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M8 5v14l11-7L8 5z"/></svg>
        <svg class="icon-pause" viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
      </button>
      <button class="control-btn" data-action="next" aria-label="Next track">
        <svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M6 18l8.5-6L6 6v12zm10-12v12h2V6h-2z"/></svg>
      </button>
      <div class="track-info">
        <span class="track-title">—</span>
        <span class="track-separator">–</span>
        <span class="track-artist">—</span>
      </div>
    `;
    parent.appendChild(this.container);

    this.titleEl = this.container.querySelector('.track-title') as HTMLElement;
    const artistEl = this.container.querySelector('.track-artist') as HTMLElement;

    engine.onTrackChange = (track: Track | null) => {
      if (track) {
        this.titleEl.textContent = track.title;
        artistEl.textContent = track.artist;
      } else {
        this.titleEl.textContent = '—';
        artistEl.textContent = '—';
      }
      this.updatePlayState();
    };

    this.container.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'prev') this.engine.previous();
      if (action === 'next') this.engine.next();
      if (action === 'play') {
        this.engine.toggle();
        this.updatePlayState();
      }
    });
  }

  updatePlayState(): void {
    this.container.classList.toggle('is-playing', this.engine.isPlaying());
  }
}
