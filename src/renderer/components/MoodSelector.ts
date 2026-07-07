import type { Mood } from '../../shared/types';
import type { MusicEngine } from '../audio/MusicEngine';

const MOODS: { id: Mood; label: string; description: string }[] = [
  { id: 'chill', label: 'Chill', description: 'Slow, relaxed beats' },
  { id: 'focus', label: 'Focus', description: 'Minimal, steady, no drops' },
  { id: 'sleep', label: 'Sleep', description: 'Extra soft, low BPM' },
];

export class MoodSelector {
  private panel: HTMLElement;
  private btn: HTMLElement;
  private open = false;
  private activeMood: Mood = 'chill';
  private engine: MusicEngine;
  private onMoodChange: (mood: Mood) => void;

  constructor(
    parent: HTMLElement,
    engine: MusicEngine,
    onMoodChange: (mood: Mood) => void,
  ) {
    this.engine = engine;
    this.onMoodChange = onMoodChange;

    this.btn = document.createElement('button');
    this.btn.className = 'icon-btn mood-btn';
    this.btn.setAttribute('aria-label', 'Mood');
    this.btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17.95V7h4V3h-6z"/>
      </svg>
    `;
    parent.appendChild(this.btn);

    this.panel = document.createElement('div');
    this.panel.className = 'mood-panel popover hidden';
    parent.appendChild(this.panel);

    this.btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    document.addEventListener('click', () => {
      if (this.open) this.close();
    });

    this.panel.addEventListener('click', (e) => e.stopPropagation());
    this.render();
  }

  setActive(mood: Mood): void {
    this.activeMood = mood;
    this.render();
  }

  private render(): void {
    this.panel.innerHTML = '';
    for (const mood of MOODS) {
      const btn = document.createElement('button');
      btn.className = `mood-option${mood.id === this.activeMood ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="mood-label">${mood.label}</span>
        <span class="mood-desc">${mood.description}</span>
      `;
      btn.addEventListener('click', () => {
        this.activeMood = mood.id;
        this.engine.setMood(mood.id);
        this.onMoodChange(mood.id);
        this.render();
        this.close();
      });
      this.panel.appendChild(btn);
    }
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
