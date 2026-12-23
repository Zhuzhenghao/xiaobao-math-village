import { Container, Graphics } from 'pixi.js';
import type { GameState, PlaceId } from '../../core/types';
import {
  createAppleTree,
  createCottonFactory,
  createMarketStall,
  createPond,
  createRedHouse,
  createRiceField,
  createRobot,
  createXiaobao,
  drawSkyAndHills,
} from '../artFactory';
import { BaseScene } from './BaseScene';

export class PlaceScene extends BaseScene {
  private sun!: Container;
  private clouds: Container[] = [];
  private fishes: Container[] = [];
  private xiaobao: { root: Container; rightArm: Container; head: Container } | null = null;
  private robot: { root: Container; arm: Container; glow: Graphics } | null = null;
  private treeWrap: Container | null = null;
  private robotTalkingTimer = 0;
  private robotHarvestTimer = 0;
  private onRobotClick?: () => void;

  constructor(place: PlaceId, state: GameState, opts?: { onRobotClick?: () => void }) {
    super();
    this.onRobotClick = opts?.onRobotClick;
    this.buildPlace(place, state);
  }

  private buildPlace(place: PlaceId, state: GameState): void {
    const bg = drawSkyAndHills(this, 360);
    this.sun = bg.sun;
    this.clouds = bg.clouds;

    if (place === 'orchard') {
      // Wooden fence
      const fence = new Graphics();
      for (let x = 80; x <= 1200; x += 64) {
        fence.roundRect(x, 345, 14, 58, 4).fill(0xd9a05b).stroke({ color: 0x8c5a2b, width: 2.5 });
      }
      fence.rect(70, 362, 1140, 10).fill(0xe6b473).stroke({ color: 0x8c5a2b, width: 2 });
      this.addChild(fence);

      this.treeWrap = new Container();
      this.treeWrap.position.set(640, 385);
      this.treeWrap.addChild(createAppleTree(state.treeStage, 1.38));
      this.addChild(this.treeWrap);

      this.xiaobao = createXiaobao(1.45);
      this.xiaobao.root.position.set(340, 490);
      this.addChild(this.xiaobao.root);

      this.robot = createRobot(1.38);
      this.robot.root.position.set(935, 480);
      this.robot.root.eventMode = 'static';
      this.robot.root.cursor = 'pointer';
      this.robot.root.on('pointertap', () => {
        this.triggerRobotWave();
        this.onRobotClick?.();
      });
      this.addChild(this.robot.root);
    } else if (place === 'market') {
      const stall = createMarketStall(1.75);
      stall.position.set(640, 330);
      this.addChild(stall);

      this.xiaobao = createXiaobao(1.35);
      this.xiaobao.root.position.set(220, 440);
      this.addChild(this.xiaobao.root);
    } else if (place === 'home') {
      const house = createRedHouse(1.7);
      house.position.set(300, 360);
      this.addChild(house);

      this.xiaobao = createXiaobao(1.55);
      this.xiaobao.root.position.set(540, 455);
      this.addChild(this.xiaobao.root);
    } else if (place === 'cotton') {
      const factory = createCottonFactory(1.65);
      factory.position.set(820, 365);
      this.addChild(factory);

      // Cotton bushes
      const bush = new Graphics();
      for (let i = 0; i < 6; i++) {
        const bx = 200 + i * 110;
        const by = 525 + (i % 2) * 20;
        bush.ellipse(bx, by, 38, 22).fill(0x52a846);
        bush.circle(bx - 12, by - 14, 12).fill(0xffffff);
        bush.circle(bx + 10, by - 16, 13).fill(0xffffff);
        bush.circle(bx, by - 24, 11).fill(0xffffff);
      }
      this.addChild(bush);

      this.xiaobao = createXiaobao(1.55);
      this.xiaobao.root.position.set(360, 485);
      this.addChild(this.xiaobao.root);
    } else if (place === 'pond') {
      const pond = createPond(2.2);
      pond.root.position.set(740, 485);
      this.fishes = pond.fishes;
      this.addChild(pond.root);

      this.xiaobao = createXiaobao(1.55);
      this.xiaobao.root.position.set(320, 485);
      this.addChild(this.xiaobao.root);
    } else if (place === 'rice') {
      const rice = createRiceField(2.0);
      rice.position.set(740, 470);
      this.addChild(rice);

      this.xiaobao = createXiaobao(1.55);
      this.xiaobao.root.position.set(310, 485);
      this.addChild(this.xiaobao.root);
    }
  }

  refreshTreeStage(stage: number): void {
    if (!this.treeWrap) return;
    this.treeWrap.removeChildren();
    this.treeWrap.addChild(createAppleTree(stage, 1.38));
  }

  triggerRobotWave(): void {
    this.robotTalkingTimer = 1.6;
  }

  triggerRobotHarvest(): void {
    this.robotHarvestTimer = 1.8;
  }

  update(dt: number, elapsed: number): void {
    this.sun.rotation += dt * 0.14;
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].x += dt * (9 + i * 3);
      if (this.clouds[i].x > 1380) this.clouds[i].x = -110;
    }

    for (let i = 0; i < this.fishes.length; i++) {
      this.fishes[i].x += Math.sin(elapsed * (2 + i * 0.5) + i) * dt * 22;
      this.fishes[i].y += Math.cos(elapsed * (2.4 + i * 0.4) + i) * dt * 7;
    }

    if (this.xiaobao) {
      this.xiaobao.head.rotation = Math.sin(elapsed * 2.2) * 0.05;
      this.xiaobao.rightArm.rotation = -0.35 + Math.sin(elapsed * 3.2) * 0.14;
    }

    if (this.treeWrap) {
      this.treeWrap.rotation = Math.sin(elapsed * 1.5) * 0.012;
    }

    if (this.robot) {
      if (this.robotHarvestTimer > 0) {
        this.robotHarvestTimer -= dt;
        this.robot.glow.visible = true;
        this.robot.arm.rotation = Math.sin(elapsed * 16) * 0.65 - 0.5;
        this.robot.arm.scale.x = 1.6 + Math.sin(elapsed * 12) * 0.35;
      } else if (this.robotTalkingTimer > 0) {
        this.robotTalkingTimer -= dt;
        this.robot.glow.visible = true;
        this.robot.arm.rotation = Math.sin(elapsed * 14) * 0.45 - 0.4;
        this.robot.arm.scale.x = 1.0;
      } else {
        this.robot.glow.visible = false;
        this.robot.arm.rotation = Math.sin(elapsed * 2) * 0.08;
        this.robot.arm.scale.x = 1.0;
      }
    }
  }
}
