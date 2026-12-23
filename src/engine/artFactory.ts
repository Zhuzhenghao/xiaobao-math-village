import { Assets, Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { WORLD_H, WORLD_W } from './scenes/BaseScene';

let xiaobaoTexture: Texture | null = null;

export async function loadXiaobaoTexture(): Promise<void> {
  try {
    xiaobaoTexture = await Assets.load<Texture>('./assets/xiaobao.png');
  } catch {
    xiaobaoTexture = null;
  }
}

export function createLabelPill(
  label: string,
  bgColor = 0xfffaf0,
  borderColor = 0xc8322b,
  textColor = 0x4a2f18,
  fontSize = 22,
): Container {
  const wrap = new Container();
  const text = new Text({
    text: label,
    style: new TextStyle({
      fontFamily: "'PingFang SC', 'Microsoft YaHei UI', 'Noto Sans SC', sans-serif",
      fontSize,
      fontWeight: '900',
      fill: textColor,
    }),
  });
  text.anchor.set(0.5);
  const padX = 18;
  const padY = 7;
  const w = Math.max(88, text.width + padX * 2);
  const h = text.height + padY * 2;
  const bg = new Graphics();
  bg.roundRect(-w / 2, -h / 2 + 3, w, h, h / 2).fill({ color: 0x000000, alpha: 0.12 });
  bg.roundRect(-w / 2, -h / 2, w, h, h / 2)
    .fill(bgColor)
    .stroke({ color: borderColor, width: 3.5 });
  wrap.addChild(bg, text);
  return wrap;
}

export function drawSkyAndHills(container: Container, horizonY = 395): { sun: Container; clouds: Container[] } {
  const sky = new Graphics();
  sky.rect(0, 0, WORLD_W, horizonY).fill(0x9bdcff);
  sky.rect(0, horizonY - 120, WORLD_W, 120).fill({ color: 0xdff5ff, alpha: 0.55 });
  container.addChild(sky);

  // Rolling hills
  const hills = new Graphics();
  hills.ellipse(260, horizonY + 35, 420, 140).fill(0x88d46c);
  hills.ellipse(980, horizonY + 15, 460, 150).fill(0x7ac962);
  hills.rect(0, horizonY, WORLD_W, WORLD_H - horizonY).fill(0x8fd970);
  hills.ellipse(640, horizonY + 260, 760, 260).fill({ color: 0xa1e27b, alpha: 0.55 });
  container.addChild(hills);

  // Animated sun
  const sun = new Container();
  sun.position.set(170, 118);
  const rays = new Graphics();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rays
      .moveTo(Math.cos(a) * 52, Math.sin(a) * 52)
      .lineTo(Math.cos(a) * 70, Math.sin(a) * 70)
      .stroke({ color: 0xffd94a, width: 7, cap: 'round' });
  }
  const core = new Graphics();
  core.circle(0, 0, 46).fill(0xffdc4d).stroke({ color: 0xffb82e, width: 4 });
  core.circle(-12, -12, 12).fill({ color: 0xfff5b8, alpha: 0.6 });
  sun.addChild(rays, core);
  container.addChild(sun);

  // Drifting clouds
  const clouds: Container[] = [];
  const cloudCoords = [
    { x: 380, y: 105, s: 1.0 },
    { x: 760, y: 82, s: 0.85 },
    { x: 1080, y: 128, s: 0.95 },
  ];
  for (const c of cloudCoords) {
    const cl = new Container();
    const g = new Graphics();
    g.circle(-28, 8, 22).fill(0xffffff);
    g.circle(0, -4, 30).fill(0xffffff);
    g.circle(30, 8, 22).fill(0xffffff);
    g.roundRect(-42, 4, 84, 24, 12).fill(0xffffff);
    cl.addChild(g);
    cl.position.set(c.x, c.y);
    cl.scale.set(c.s);
    cl.alpha = 0.92;
    container.addChild(cl);
    clouds.push(cl);
  }

  return { sun, clouds };
}

/**
 * Draw Xiaobao using her high-resolution transparent cartoon sprite
 * (falls back to procedural vector if texture fails to load).
 */
export function createXiaobao(scale = 1): { root: Container; rightArm: Container; head: Container } {
  const root = new Container();
  root.scale.set(scale);

  // Ground shadow
  const shadow = new Graphics();
  shadow.ellipse(0, 56, 30, 9).fill({ color: 0x000000, alpha: 0.17 });
  root.addChild(shadow);

  const rightArm = new Container();
  const head = new Container();

  if (xiaobaoTexture) {
    const sprite = new Sprite(xiaobaoTexture);
    sprite.anchor.set(0.5, 1);
    // Normalize height to ~134px at scale=1 so StartScene (1.9x), PlaceScene (1.5x), MapScene (0.75x) look great
    const targetH = 136;
    const ratio = targetH / Math.max(1, xiaobaoTexture.height);
    sprite.scale.set(ratio);
    sprite.position.set(0, 58);
    head.addChild(sprite);
    root.addChild(head, rightArm);
    return { root, rightArm, head };
  }

  // Fallback simple vector if texture unavailable
  const fallback = new Graphics();
  fallback.circle(0, -10, 26).fill(0xffe2c6).stroke({ color: 0x4a2f18, width: 2.5 });
  head.addChild(fallback);
  root.addChild(head, rightArm);
  return { root, rightArm, head };
}

/** Draw the cute red-and-white Harvest Robot with blue screen face & movable arm. */
export function createRobot(scale = 1): { root: Container; arm: Container; glow: Graphics } {
  const root = new Container();
  root.scale.set(scale);

  const glow = new Graphics();
  glow.circle(0, -10, 62).fill({ color: 0xffe45e, alpha: 0.35 });
  glow.visible = false;
  root.addChild(glow);

  const shadow = new Graphics();
  shadow.ellipse(0, 62, 34, 10).fill({ color: 0x000000, alpha: 0.16 });
  root.addChild(shadow);

  // Wheels / feet
  const feet = new Graphics();
  feet.roundRect(-24, 44, 16, 16, 6).fill(0x4d5b6b).stroke({ color: 0x2c3642, width: 2.5 });
  feet.roundRect(8, 44, 16, 16, 6).fill(0x4d5b6b).stroke({ color: 0x2c3642, width: 2.5 });
  root.addChild(feet);

  // Movable mechanical arm
  const arm = new Container();
  arm.position.set(-28, 8);
  const armGfx = new Graphics();
  armGfx.roundRect(-28, -5, 32, 10, 5).fill(0xd9e4ec).stroke({ color: 0x4d5b6b, width: 2.5 });
  armGfx.arc(-32, 0, 8, Math.PI * 0.3, Math.PI * 1.7).stroke({ color: 0xe6463a, width: 4, cap: 'round' });
  arm.addChild(armGfx);
  root.addChild(arm);

  // Right passive arm
  const rArm = new Graphics();
  rArm.roundRect(24, 2, 14, 22, 6).fill(0xd9e4ec).stroke({ color: 0x4d5b6b, width: 2.5 });
  root.addChild(rArm);

  // Red-white torso
  const body = new Graphics();
  body.roundRect(-28, -6, 56, 52, 14).fill(0xf7fafc).stroke({ color: 0x4d5b6b, width: 3 });
  body.roundRect(-22, 4, 44, 32, 8).fill(0xe6463a);
  body.circle(-8, 20, 5).fill(0xffd23f);
  body.circle(8, 20, 5).fill(0x6fd06a);
  root.addChild(body);

  // Head + antenna + blue screen face
  const head = new Graphics();
  head.moveTo(0, -48).lineTo(0, -64).stroke({ color: 0x4d5b6b, width: 3.5 });
  head.circle(0, -67, 6).fill(0xffd23f).stroke({ color: 0xc97b00, width: 2 });
  head.roundRect(-30, -50, 60, 44, 14).fill(0xe6463a).stroke({ color: 0x8c1f19, width: 3 });
  head.roundRect(-23, -43, 46, 30, 8).fill(0x2d8cff);
  // Happy digital eyes
  head.circle(-9, -30, 4.5).fill(0xcbf3ff);
  head.circle(9, -30, 4.5).fill(0xcbf3ff);
  head.arc(0, -24, 6, 0.1 * Math.PI, 0.9 * Math.PI).stroke({ color: 0xcbf3ff, width: 2.5, cap: 'round' });
  root.addChild(head);

  return { root, arm, glow };
}

/** Draw the apple tree at stage 0..5. */
export function createAppleTree(stage: number, scale = 1): Container {
  const root = new Container();
  root.scale.set(scale);

  const shadow = new Graphics();
  shadow.ellipse(0, 128, 92, 22).fill({ color: 0x000000, alpha: 0.14 });
  root.addChild(shadow);

  // Trunk & branches
  const trunk = new Graphics();
  trunk
    .moveTo(-24, 125)
    .lineTo(-16, -10)
    .lineTo(16, -10)
    .lineTo(26, 125)
    .closePath()
    .fill(0x8d5a34)
    .stroke({ color: 0x5c361b, width: 4 });
  // Branches
  trunk.moveTo(-8, 12).lineTo(-56, -42).stroke({ color: 0x7a4b29, width: 12, cap: 'round' });
  trunk.moveTo(8, 10).lineTo(58, -46).stroke({ color: 0x7a4b29, width: 12, cap: 'round' });
  trunk.moveTo(0, -4).lineTo(0, -64).stroke({ color: 0x7a4b29, width: 10, cap: 'round' });
  root.addChild(trunk);

  // Foliage depends on stage
  const canopy = new Graphics();
  if (stage === 0) {
    // Sleeping early spring sparse twigs + subtle buds
    canopy.circle(-54, -46, 16).fill(0x9ac77c);
    canopy.circle(56, -50, 16).fill(0x9ac77c);
    canopy.circle(0, -68, 20).fill(0xa8d488);
    const zzz = new Text({
      text: 'Zzz',
      style: new TextStyle({ fontSize: 28, fontWeight: '900', fill: 0x3f8fd6 }),
    });
    zzz.position.set(42, -110);
    root.addChild(canopy, zzz);
    return root;
  }

  const canopyColor = stage === 1 ? 0x7bd363 : 0x4fae4c;
  const highlightColor = stage === 1 ? 0x9ce37f : 0x6fd06a;
  const radiusScale = stage === 1 ? 0.78 : 1.0;

  canopy.circle(-66 * radiusScale, -46, 56 * radiusScale).fill(canopyColor);
  canopy.circle(66 * radiusScale, -48, 56 * radiusScale).fill(canopyColor);
  canopy.circle(-28 * radiusScale, -92, 62 * radiusScale).fill(canopyColor);
  canopy.circle(32 * radiusScale, -90, 60 * radiusScale).fill(canopyColor);
  canopy.circle(0, -56, 68 * radiusScale).fill(highlightColor);
  root.addChild(canopy);

  // Stage-specific details
  const details = new Graphics();
  const spots = [
    { x: -64, y: -56 },
    { x: -24, y: -96 },
    { x: 26, y: -98 },
    { x: 66, y: -54 },
    { x: -34, y: -32 },
    { x: 34, y: -30 },
    { x: 0, y: -64 },
    { x: 4, y: -116 },
  ];

  if (stage === 2) {
    // Pink-white blossoms
    for (const s of spots) {
      details.circle(s.x, s.y, 10).fill(0xffd6e7);
      details.circle(s.x, s.y, 4).fill(0xffd23f);
    }
  } else if (stage === 3) {
    // Small green apples
    for (const s of spots) {
      details.circle(s.x, s.y, 10).fill(0x9be54b).stroke({ color: 0x3f8c27, width: 2 });
    }
  } else if (stage === 4) {
    // Growing reddish apples + 2 little bugs
    for (const s of spots) {
      details.circle(s.x, s.y, 14).fill(0xf26449).stroke({ color: 0xa1281d, width: 2.5 });
      details.circle(s.x - 4, s.y - 4, 3.5).fill({ color: 0xffffff, alpha: 0.4 });
    }
    // Cute cartoon bugs
    for (const bx of [-48, 52]) {
      details.ellipse(bx, -20, 9, 6).fill(0x6b4226);
      details.circle(bx - 7, -21, 4).fill(0x3a2010);
    }
  } else if (stage === 5) {
    // Big gleaming ripe red apples!
    for (const s of spots) {
      details.circle(s.x, s.y, 17).fill(0xe63932).stroke({ color: 0x8c1914, width: 3 });
      details.ellipse(s.x - 5, s.y - 5, 4, 6).fill({ color: 0xffffff, alpha: 0.45 });
      details.ellipse(s.x + 5, s.y - 17, 6, 3).fill(0x52b848);
    }
  }
  root.addChild(details);
  return root;
}

/** Draw the Red House (小宝的家) */
export function createRedHouse(scale = 1): Container {
  const root = new Container();
  root.scale.set(scale);

  const g = new Graphics();
  // Chimney
  g.roundRect(38, -78, 22, 42, 4).fill(0xa82a23).stroke({ color: 0x6b1814, width: 3 });
  // Walls
  g.roundRect(-72, -20, 144, 96, 12).fill(0xf25c54).stroke({ color: 0x8c1f19, width: 4 });
  // Roof
  g.moveTo(-88, -16).lineTo(0, -86).lineTo(88, -16).closePath().fill(0xc8322b).stroke({ color: 0x6b1814, width: 4 });
  // Heart attic window
  g.circle(-7, -42, 8).fill(0xfffaf0);
  g.circle(7, -42, 8).fill(0xfffaf0);
  g.moveTo(-14, -39).lineTo(0, -25).lineTo(14, -39).closePath().fill(0xfffaf0);
  // Round window
  g.circle(-32, 22, 20).fill(0xfffaf0).stroke({ color: 0x8c1f19, width: 3.5 });
  g.moveTo(-52, 22).lineTo(-12, 22).stroke({ color: 0x8c1f19, width: 3 });
  g.moveTo(-32, 2).lineTo(-32, 42).stroke({ color: 0x8c1f19, width: 3 });
  // Door
  g.roundRect(14, 16, 38, 60, 14).fill(0x7c4524).stroke({ color: 0x4a2612, width: 3.5 });
  g.circle(42, 48, 4.5).fill(0xffd23f);
  root.addChild(g);
  return root;
}

/** Draw Market Stall */
export function createMarketStall(scale = 1): Container {
  const root = new Container();
  root.scale.set(scale);
  const g = new Graphics();
  // Counter
  g.roundRect(-78, 12, 156, 54, 10).fill(0xd99b52).stroke({ color: 0x7c4a1d, width: 4 });
  // Posts
  g.rect(-68, -42, 10, 56).fill(0x9e632b);
  g.rect(58, -42, 10, 56).fill(0x9e632b);
  // Striped awning
  const stripes = 6;
  const sw = 172 / stripes;
  for (let i = 0; i < stripes; i++) {
    g.roundRect(-86 + i * sw, -62, sw + 1, 30, 6)
      .fill(i % 2 === 0 ? 0xe6463a : 0xfffaf0)
      .stroke({ color: 0x8c1f19, width: 2.5 });
  }
  // Apples on display
  for (let i = -2; i <= 2; i++) {
    g.circle(i * 22, 6, 10)
      .fill(0xe63932)
      .stroke({ color: 0x8c1914, width: 2 });
  }
  root.addChild(g);
  return root;
}

/** Draw Cotton Factory */
export function createCottonFactory(scale = 1): Container {
  const root = new Container();
  root.scale.set(scale);
  const g = new Graphics();
  // Chimney
  g.roundRect(42, -88, 22, 64, 4).fill(0xf3e8d2).stroke({ color: 0x7c5c3e, width: 3 });
  g.roundRect(38, -94, 30, 12, 4).fill(0xd6453a);
  // Building
  g.roundRect(-74, -22, 148, 92, 10).fill(0xfff6e5).stroke({ color: 0x7c5c3e, width: 4 });
  // Sawtooth blue roof
  for (let i = 0; i < 3; i++) {
    const x = -74 + i * 48;
    g.moveTo(x, -22)
      .lineTo(x + 24, -50)
      .lineTo(x + 48, -22)
      .closePath()
      .fill(0x4b93d6)
      .stroke({ color: 0x265c8c, width: 3 });
  }
  // Windows & door
  g.roundRect(-56, -4, 30, 26, 6).fill(0xbfe8ff).stroke({ color: 0x5c7a94, width: 3 });
  g.roundRect(26, -4, 30, 26, 6).fill(0xbfe8ff).stroke({ color: 0x5c7a94, width: 3 });
  g.roundRect(-18, 18, 36, 52, 14).fill(0x7c4524).stroke({ color: 0x4a2612, width: 3 });
  // Cotton emblem
  g.circle(-6, -4, 9).fill(0xffffff);
  g.circle(6, -4, 9).fill(0xffffff);
  g.circle(0, -11, 9).fill(0xffffff);
  root.addChild(g);
  return root;
}

/** Draw Pond with swimming fish */
export function createPond(scale = 1): { root: Container; fishes: Container[] } {
  const root = new Container();
  root.scale.set(scale);
  const g = new Graphics();
  g.ellipse(0, 10, 104, 60).fill(0x52b6f5).stroke({ color: 0x2c82c9, width: 5 });
  g.ellipse(-18, 0, 74, 36).fill({ color: 0x8fd8ff, alpha: 0.5 });
  // Lily pads
  g.ellipse(-54, 28, 18, 10).fill(0x52b848).stroke({ color: 0x2d7a26, width: 2 });
  g.ellipse(54, 26, 16, 9).fill(0x52b848).stroke({ color: 0x2d7a26, width: 2 });
  g.circle(-54, 24, 5).fill(0xff9bb8);
  root.addChild(g);

  const fishes: Container[] = [];
  const fishPositions = [
    { x: -24, y: -4, s: 1.0 },
    { x: 24, y: 12, s: 0.85 },
    { x: 6, y: -20, s: 0.72 },
  ];
  for (const fp of fishPositions) {
    const f = new Container();
    const fg = new Graphics();
    fg.ellipse(0, 0, 16, 9).fill(0xff8a2b).stroke({ color: 0xb34c00, width: 2 });
    fg.moveTo(-14, 0).lineTo(-24, -8).lineTo(-24, 8).closePath().fill(0xffa94d);
    fg.circle(8, -2, 2.5).fill(0x2b1a0e);
    f.addChild(fg);
    f.position.set(fp.x, fp.y);
    f.scale.set(fp.s);
    root.addChild(f);
    fishes.push(f);
  }
  return { root, fishes };
}

/** Draw Rice Field with Scarecrow */
export function createRiceField(scale = 1): Container {
  const root = new Container();
  root.scale.set(scale);
  const g = new Graphics();
  g.roundRect(-84, -20, 140, 82, 16).fill(0xd6b85a).stroke({ color: 0x997926, width: 3 });
  // Rice stalks
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const rx = -66 + col * 26;
      const ry = -6 + row * 24;
      g.moveTo(rx, ry + 16)
        .lineTo(rx, ry - 6)
        .stroke({ color: 0x5c9e38, width: 3 });
      g.ellipse(rx + 4, ry - 8, 7, 4).fill(0xffcc33);
    }
  }
  // Scarecrow
  g.moveTo(64, 56).lineTo(64, -24).stroke({ color: 0x7c4524, width: 6 });
  g.moveTo(38, 0).lineTo(90, 0).stroke({ color: 0x7c4524, width: 5 });
  g.moveTo(50, 32).lineTo(64, -4).lineTo(78, 32).closePath().fill(0xe6463a);
  g.circle(64, -18, 12).fill(0xffe0b2).stroke({ color: 0x6b4423, width: 2 });
  g.moveTo(44, -24).lineTo(64, -42).lineTo(84, -24).closePath().fill(0xf2b84b).stroke({ color: 0x8c5a14, width: 2.5 });
  root.addChild(g);
  return root;
}
