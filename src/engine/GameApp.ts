import { Application, Container } from 'pixi.js';
import { loadXiaobaoTexture } from './artFactory';
import { ParticleSystem, type ParticleKind } from './ParticleSystem';
import { BaseScene, WORLD_H, WORLD_W } from './scenes/BaseScene';

export class GameApp {
  private app!: Application;
  private worldRoot = new Container();
  private sceneLayer = new Container();
  private particles = new ParticleSystem();
  private currentScene: BaseScene | null = null;
  private elapsed = 0;

  async init(mountEl: HTMLElement): Promise<void> {
    this.app = new Application();
    await this.app.init({
      background: '#bfe8ff',
      resizeTo: mountEl,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    });

    await loadXiaobaoTexture();

    mountEl.innerHTML = '';
    mountEl.appendChild(this.app.canvas);

    this.worldRoot.addChild(this.sceneLayer, this.particles);
    this.app.stage.addChild(this.worldRoot);

    this.fitWorld();
    window.addEventListener('resize', () => this.fitWorld());

    this.app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.elapsed += dt;
      this.currentScene?.update(dt, this.elapsed);
      this.particles.update(dt);
    });
  }

  private fitWorld(): void {
    if (!this.app) return;
    const vw = this.app.screen.width;
    const vh = this.app.screen.height;
    // Cover-like fit that keeps the core 1280x760 stage crisp and centered
    const scale = Math.min(vw / WORLD_W, vh / WORLD_H);
    const fillScale = Math.max(scale, Math.min(vw / WORLD_W, vh / WORLD_H));
    this.worldRoot.scale.set(fillScale);
    this.worldRoot.position.set(
      (vw - WORLD_W * fillScale) / 2,
      (vh - WORLD_H * fillScale) / 2
    );
  }

  setScene(scene: BaseScene): void {
    if (this.currentScene) {
      this.currentScene.onExit();
      this.sceneLayer.removeChild(this.currentScene);
      this.currentScene.destroy({ children: true });
    }
    this.currentScene = scene;
    this.sceneLayer.addChild(scene);
    scene.onEnter();
  }

  getScene<T extends BaseScene>(): T | null {
    return this.currentScene as T | null;
  }

  burstParticles(x: number, y: number, kind: ParticleKind, count = 24): void {
    this.particles.burst(x, y, kind, count);
  }
}
