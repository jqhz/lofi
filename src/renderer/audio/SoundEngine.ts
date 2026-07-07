import { Howl } from 'howler';
import type { SoundscapeDef } from '../../shared/types';

export class SoundEngine {
  private sounds = new Map<string, Howl>();
  private definitions: SoundscapeDef[] = [];
  private activeIds = new Set<string>();
  private individualVolumes = new Map<string, number>();
  private masterVolume = 0.7;
  private muted = false;

  loadDefinitions(definitions: SoundscapeDef[]): void {
    this.definitions = definitions;
    for (const def of definitions) {
      if (!this.sounds.has(def.id)) {
        const howl = new Howl({
          src: [window.lofi.getAssetUrl(`sounds/${def.file}`)],
          loop: true,
          volume: 0,
        });
        this.sounds.set(def.id, howl);
      }
    }
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = volume / 100;
    this.applyVolumes();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolumes();
  }

  setIndividualVolume(id: string, volume: number): void {
    this.individualVolumes.set(id, volume / 100);
    this.applyVolumeFor(id);
  }

  getIndividualVolume(id: string): number {
    return (this.individualVolumes.get(id) ?? 0.7) * 100;
  }

  isActive(id: string): boolean {
    return this.activeIds.has(id);
  }

  toggle(id: string): boolean {
    if (this.activeIds.has(id)) {
      this.deactivate(id);
      return false;
    }
    this.activate(id);
    return true;
  }

  activate(id: string): void {
    const howl = this.sounds.get(id);
    if (!howl) return;

    this.activeIds.add(id);
    if (!this.individualVolumes.has(id)) {
      this.individualVolumes.set(id, 0.7);
    }
    this.applyVolumeFor(id);
    if (!howl.playing()) {
      howl.play();
    }
  }

  deactivate(id: string): void {
    const howl = this.sounds.get(id);
    if (!howl) return;

    this.activeIds.delete(id);
    howl.fade(howl.volume(), 0, 300);
    setTimeout(() => {
      if (!this.activeIds.has(id)) {
        howl.pause();
      }
    }, 300);
  }

  restoreActive(ids: string[]): void {
    for (const id of ids) {
      this.activate(id);
    }
  }

  getActiveIds(): string[] {
    return [...this.activeIds];
  }

  getVolumeMap(): Record<string, number> {
    const map: Record<string, number> = {};
    for (const [id, vol] of this.individualVolumes) {
      map[id] = Math.round(vol * 100);
    }
    return map;
  }

  private applyVolumes(): void {
    for (const id of this.activeIds) {
      this.applyVolumeFor(id);
    }
  }

  private applyVolumeFor(id: string): void {
    const howl = this.sounds.get(id);
    if (!howl) return;

    const individual = this.individualVolumes.get(id) ?? 0.7;
    const vol = this.muted ? 0 : individual * this.masterVolume;
    howl.volume(vol);
  }
}
