import { Container, Graphics } from 'pixi.js';
import type { PlaceId, VillageGuide } from '../../core/types';
import {
  createAppleTree,
  createCottonFactory,
  createLabelPill,
  createMarketStall,
  createPond,
  createRedHouse,
  createRiceField,
  createXiaobao,
  drawSkyAndHills,
} from '../artFactory';
import { BaseScene } from './BaseScene';

const MAP_NODES: Record<PlaceId, { x: number; y: number; name: string; color: number }> = {
  home: { x: 220, y: 318, name: '小宝的家', color: 0xc8322b },
  orchard: { x: 520, y: 275, name: '苹果园', color: 0x3b9637 },
  cotton: { x: 960, y: 268, name: '棉花厂', color: 0x327ec2 },
  market: { x: 670, y: 468, name: '集市', color: 0xd97316 },
  rice: { x: 255, y: 558, name: '稻田', color: 0xa67c1e },
  pond: { x: 995, y: 552, name: '鱼塘', color: 0x2682c4 },
};

export class MapScene extends BaseScene {
  private sun: Container;
  private clouds: Container[];
  private fishes: Container[] = [];
  private placeContainers = new Map<PlaceId, Container>();
  private orchardTreeWrap = new Container();
  private targetRing = new Graphics();
  private arrowWrap = new Container();
  private xiaobao: { root: Container; rightArm: Container; head: Container };
  private xiaobaoTarget = { x: 670, y: 468 };
  private guidePlace: PlaceId = 'market';
  private onSelectPlace: (place: PlaceId) => void;

  constructor(onSelectPlace: (place: PlaceId) => void) {
    super();
    this.onSelectPlace = onSelectPlace;

    const bg = drawSkyAndHills(this, 270);
    this.sun = bg.sun;
    this.clouds = bg.clouds;

    // Winding village paths
    const paths = new Graphics();
    paths
      .moveTo(220, 360)
      .quadraticCurveTo(440, 380, 670, 470)
      .quadraticCurveTo(860, 410, 960, 320)
      .moveTo(670, 470)
      .quadraticCurveTo(460, 560, 265, 565)
      .moveTo(670, 470)
      .quadraticCurveTo(840, 540, 985, 550)
      .moveTo(520, 315)
      .lineTo(650, 455)
      .stroke({ color: 0xf7e3b5, width: 34, cap: 'round', join: 'round' });
    paths
      .moveTo(220, 360)
      .quadraticCurveTo(440, 380, 670, 470)
      .quadraticCurveTo(860, 410, 960, 320)
      .stroke({ color: 0xfff3d4, width: 14, cap: 'round' });
    this.addChild(paths);

    // Pulsing target ring (under buildings)
    this.addChild(this.targetRing);

    // Place nodes
    this.addPlace('home', createRedHouse(0.92));
    this.addPlace('orchard', this.orchardTreeWrap);
    this.addPlace('cotton', createCottonFactory(0.9));
    this.addPlace('market', createMarketStall(0.95));
    this.addPlace('rice', createRiceField(0.9));
    const pond = createPond(0.95);
    this.fishes = pond.fishes;
    this.addPlace('pond', pond.root);

    // Animated Xiaobao standing on the map
    this.xiaobao = createXiaobao(0.75);
    this.xiaobao.root.position.set(340, 400);
    this.xiaobaoTarget = { x: 340, y: 400 };
    this.addChild(this.xiaobao.root);

    // Bouncing guide arrow (on top)
    this.arrowWrap.eventMode = 'static';
    this.arrowWrap.cursor = 'pointer';
    this.arrowWrap.on('pointertap', () => this.onSelectPlace(this.guidePlace));
    this.addChild(this.arrowWrap);

    this.setTreeStage(0);
  }

  private addPlace(id: PlaceId, visual: Container): void {
    const cfg = MAP_NODES[id];
    const node = new Container();
    node.position.set(cfg.x, cfg.y);
    node.eventMode = 'static';
    node.cursor = 'pointer';
    node.addChild(visual);

    const pill = createLabelPill(cfg.name, 0xfffaf0, cfg.color, 0x4a2f18, 20);
    pill.position.set(0, 74);
    node.addChild(pill);

    node.on('pointerover', () => node.scale.set(1.06));
    node.on('pointerout', () => node.scale.set(1.0));
    node.on('pointertap', () => {
      this.xiaobaoTarget = { x: cfg.x, y: cfg.y + 42 };
      this.onSelectPlace(id);
    });

    this.addChild(node);
    this.placeContainers.set(id, node);
  }

  setTreeStage(stage: number): void {
    this.orchardTreeWrap.removeChildren();
    const tree = createAppleTree(stage, 0.58);
    tree.position.set(0, 4);
    this.orchardTreeWrap.addChild(tree);
  }

  setGuide(guide: VillageGuide): void {
    this.guidePlace = guide.place;
    const node = MAP_NODES[guide.place];

    this.targetRing.clear();
    this.targetRing.circle(node.x, node.y + 10, 108).stroke({ color: 0xffd23f, width: 7 });
    this.targetRing.circle(node.x, node.y + 10, 92).fill({ color: 0xffe97d, alpha: 0.22 });

    this.arrowWrap.removeChildren();
    this.arrowWrap.position.set(node.x, node.y - 118);

    const pill = createLabelPill(guide.label, 0xffd23f, 0xc9660d, 0x4a2f18, 21);
    pill.position.set(0, -34);

    const arrow = new Graphics();
    arrow
      .moveTo(-16, -6)
      .lineTo(16, -6)
      .lineTo(16, 16)
      .lineTo(30, 16)
      .lineTo(0, 44)
      .lineTo(-30, 16)
      .lineTo(-16, 16)
      .closePath()
      .fill(0xffbe2e)
      .stroke({ color: 0xb85806, width: 3.5, join: 'round' });

    this.arrowWrap.addChild(arrow, pill);
    this.xiaobaoTarget = { x: node.x - 90, y: node.y + 38 };
  }

  update(dt: number, elapsed: number): void {
    this.sun.rotation += dt * 0.14;
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].x += dt * (9 + i * 3.5);
      if (this.clouds[i].x > 1380) this.clouds[i].x = -110;
    }

    // Swim fish smoothly inside pond
    for (let i = 0; i < this.fishes.length; i++) {
      this.fishes[i].x += Math.sin(elapsed * (1.8 + i * 0.5) + i) * dt * 16;
      this.fishes[i].y += Math.cos(elapsed * (2.2 + i * 0.4) + i) * dt * 6;
    }

    // Bounce guide arrow & pulse ring
    const node = MAP_NODES[this.guidePlace];
    this.arrowWrap.y = node.y - 118 + Math.sin(elapsed * 5.2) * 9;
    this.targetRing.alpha = 0.55 + Math.sin(elapsed * 4.0) * 0.35;

    // Smoothly walk Xiaobao toward target
    const dx = this.xiaobaoTarget.x - this.xiaobao.root.x;
    const dy = this.xiaobaoTarget.y - this.xiaobao.root.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 3) {
      const speed = Math.min(dist, dt * 260);
      this.xiaobao.root.x += (dx / dist) * speed;
      this.xiaobao.root.y += (dy / dist) * speed + Math.sin(elapsed * 18) * 1.4;
    } else {
      this.xiaobao.rightArm.rotation = -0.3 + Math.sin(elapsed * 3.5) * 0.15;
    }
  }
}
