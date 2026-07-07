import type { Scene } from '../../shared/types';

export class ScenePicker {
  private container: HTMLElement;
  private scenes: Scene[] = [];
  private activeId = '';
  private onSelect: (scene: Scene) => void;

  constructor(
    parent: HTMLElement,
    scenes: Scene[],
    onSelect: (scene: Scene) => void,
  ) {
    this.scenes = scenes;
    this.onSelect = onSelect;
    this.container = document.createElement('div');
    this.container.className = 'scene-picker';
    parent.appendChild(this.container);
    this.render();
  }

  setActive(id: string): void {
    this.activeId = id;
    this.render();
  }

  private render(): void {
    this.container.innerHTML = '';
    for (const scene of this.scenes) {
      const btn = document.createElement('button');
      btn.className = `scene-thumb${scene.id === this.activeId ? ' active' : ''}`;
      btn.title = scene.name;

      const img = document.createElement('img');
      img.src = window.lofi.getAssetUrl(`scenes/${scene.background}`);
      img.alt = scene.name;
      btn.appendChild(img);

      const label = document.createElement('span');
      label.className = 'scene-thumb-label';
      label.textContent = scene.name;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        this.activeId = scene.id;
        this.render();
        this.onSelect(scene);
      });

      this.container.appendChild(btn);
    }
  }
}
