import type { Container } from 'pixi.js';
import { createAppleTree, createRedHouse, createXiaobao, drawSkyAndHills } from '../artFactory';
import { BaseScene } from './BaseScene';

export class StartScene extends BaseScene {
  private sun: Container;
  private clouds: Container[];
  private xiaobao: { root: Container; rightArm: Container; head: Container };
  private tree: Container;

  constructor() {
    super();
    const bg = drawSkyAndHills(this, 420);
    this.sun = bg.sun;
    this.clouds = bg.clouds;

    const house = createRedHouse(1.25);
    house.position.set(275, 445);
    this.addChild(house);

    this.tree = createAppleTree(5, 1.05);
    this.tree.position.set(1005, 445);
    this.addChild(this.tree);

    this.xiaobao = createXiaobao(1.9);
    this.xiaobao.root.position.set(640, 505);
    this.addChild(this.xiaobao.root);
  }

  update(dt: number, elapsed: number): void {
    this.sun.rotation += dt * 0.14;
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].x += dt * (10 + i * 4);
      if (this.clouds[i].x > 1380) this.clouds[i].x = -110;
    }
    // Gentle cheerful breathing and waving
    this.xiaobao.root.y = 505 + Math.sin(elapsed * 2.8) * 5;
    this.xiaobao.rightArm.rotation = -2.3 + Math.sin(elapsed * 7.5) * 0.35;
    this.xiaobao.head.rotation = Math.sin(elapsed * 2.1) * 0.06;
    this.tree.rotation = Math.sin(elapsed * 1.4) * 0.015;
  }
}
