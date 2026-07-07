import { Howl } from 'howler';
import type { Mood, Track } from '../../shared/types';

const CROSSFADE_MS = 2000;

export class MusicEngine {
  private tracks: Track[] = [];
  private mood: Mood = 'chill';
  private shuffledQueue: Track[] = [];
  private queueIndex = 0;
  private currentHowl: Howl | null = null;
  private nextHowl: Howl | null = null;
  private volume = 0.7;
  private muted = false;
  private playing = false;
  private crossfading = false;

  onTrackChange: ((track: Track | null) => void) | null = null;

  async loadTracks(tracks: Track[]): Promise<void> {
    this.tracks = tracks;
    this.rebuildQueue();
  }

  setMood(mood: Mood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.rebuildQueue();
    if (this.playing) {
      this.crossfadeTo(this.getCurrentTrack());
    }
  }

  setVolume(volume: number): void {
    this.volume = volume / 100;
    this.applyVolume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolume();
  }

  getCurrentTrack(): Track | null {
    if (this.shuffledQueue.length === 0) return null;
    return this.shuffledQueue[this.queueIndex] ?? null;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  play(): void {
    const track = this.getCurrentTrack();
    if (!track) return;

    if (this.currentHowl && !this.crossfading) {
      this.currentHowl.play();
      this.playing = true;
      return;
    }

    this.playTrack(track);
    this.playing = true;
  }

  pause(): void {
    this.currentHowl?.pause();
    this.playing = false;
  }

  toggle(): void {
    if (this.playing) {
      this.pause();
    } else {
      this.play();
    }
  }

  next(): void {
    this.advanceQueue(1);
    this.crossfadeTo(this.getCurrentTrack());
  }

  previous(): void {
    const howl = this.currentHowl;
    if (howl && howl.seek() > 3) {
      howl.seek(0);
      return;
    }
    this.advanceQueue(-1);
    this.crossfadeTo(this.getCurrentTrack());
  }

  private rebuildQueue(): void {
    const filtered = this.tracks.filter((t) => t.mood === this.mood);
    this.shuffledQueue = this.shuffle(filtered.length > 0 ? filtered : this.tracks);
    this.queueIndex = 0;
  }

  private advanceQueue(delta: number): void {
    if (this.shuffledQueue.length === 0) return;
    this.queueIndex =
      (this.queueIndex + delta + this.shuffledQueue.length) %
      this.shuffledQueue.length;
  }

  private shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private playTrack(track: Track): void {
    this.stopCurrent();

    const howl = this.createHowl(track, () => {
      if (!this.crossfading) {
        this.advanceQueue(1);
        this.crossfadeTo(this.getCurrentTrack());
      }
    });

    this.currentHowl = howl;
    howl.play();
    this.onTrackChange?.(track);
  }

  private crossfadeTo(track: Track | null): void {
    if (!track) return;

    this.crossfading = true;
    const outgoing = this.currentHowl;
    const incoming = this.createHowl(track, () => {
      this.crossfading = false;
      this.advanceQueue(1);
      this.crossfadeTo(this.getCurrentTrack());
    });

    incoming.volume(0);
    incoming.play();

    const start = performance.now();
    const targetVol = this.muted ? 0 : this.volume;

    const fade = (now: number) => {
      const t = Math.min((now - start) / CROSSFADE_MS, 1);
      incoming.volume(targetVol * t);
      if (outgoing) {
        outgoing.volume(targetVol * (1 - t));
      }
      if (t < 1) {
        requestAnimationFrame(fade);
      } else {
        outgoing?.stop();
        outgoing?.unload();
        if (this.currentHowl === outgoing) {
          this.currentHowl = incoming;
        }
        this.crossfading = false;
      }
    };

    requestAnimationFrame(fade);
    this.currentHowl = incoming;
    this.onTrackChange?.(track);
  }

  private createHowl(track: Track, onEnd: () => void): Howl {
    return new Howl({
      src: [window.lofi.getAssetUrl(`music/${track.file}`)],
      html5: true,
      volume: this.muted ? 0 : this.volume,
      onend: onEnd,
    });
  }

  private stopCurrent(): void {
    if (this.currentHowl) {
      this.currentHowl.stop();
      this.currentHowl.unload();
      this.currentHowl = null;
    }
  }

  private applyVolume(): void {
    const vol = this.muted ? 0 : this.volume;
    this.currentHowl?.volume(vol);
    this.nextHowl?.volume(vol);
  }
}
