import { Container } from 'pixi.js';

export const WORLD_W = 1280;
export const WORLD_H = 760;

export abstract class BaseScene extends Container {
  abstract update(dt: number, elapsed: number): void;
  onEnter(): void {}
  onExit(): void {}
}
