import type { SoundscapeDef } from '../../shared/types';
import type { SoundEngine } from '../audio/SoundEngine';

export class SoundscapeToggle {
  private container: HTMLElement;
  private def: SoundscapeDef;
  private engine: SoundEngine;
  private onChange: () => void;

  constructor(
    parent: HTMLElement,
    def: SoundscapeDef,
    engine: SoundEngine,
    onChange: () => void,
  ) {
    this.def = def;
    this.engine = engine;
    this.onChange = onChange;

    this.container = document.createElement('div');
    this.container.className = 'soundscape-item';
    this.render();
    parent.appendChild(this.container);
  }

  refresh(): void {
    this.render();
  }

  private render(): void {
    const active = this.engine.isActive(this.def.id);
    this.container.innerHTML = '';

    const btn = document.createElement('button');
    btn.className = `soundscape-pill${active ? ' active' : ''}`;
    btn.innerHTML = `<span class="soundscape-icon">${this.def.icon}</span><span>${this.def.label}</span>`;
    btn.addEventListener('click', () => {
      this.engine.toggle(this.def.id);
      this.onChange();
      this.render();
    });
    this.container.appendChild(btn);

    if (active) {
      const sliderWrap = document.createElement('div');
      sliderWrap.className = 'soundscape-slider-wrap';

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(this.engine.getIndividualVolume(this.def.id));
      slider.className = 'volume-slider soundscape-volume';
      slider.addEventListener('input', () => {
        this.engine.setIndividualVolume(this.def.id, Number(slider.value));
        this.onChange();
      });

      sliderWrap.appendChild(slider);
      this.container.appendChild(sliderWrap);
    }
  }
}

export class SoundscapePanel {
  private container: HTMLElement;
  private toggles: SoundscapeToggle[] = [];

  constructor(
    parent: HTMLElement,
    definitions: SoundscapeDef[],
    engine: SoundEngine,
    onChange: () => void,
  ) {
    this.container = document.createElement('div');
    this.container.className = 'soundscape-panel';
    parent.appendChild(this.container);

    for (const def of definitions) {
      const toggle = new SoundscapeToggle(
        this.container,
        def,
        engine,
        onChange,
      );
      this.toggles.push(toggle);
    }
  }

  refresh(): void {
    for (const toggle of this.toggles) {
      toggle.refresh();
    }
  }
}
