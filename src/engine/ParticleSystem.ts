import { Container, Graphics } from 'pixi.js';

export type ParticleKind = 'confetti' | 'coin' | 'water' | 'sparkle' | 'petal' | 'mist';

interface Particle {
  gfx: Graphics;
  vx: number;
  vy: number;
  gravity: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  scaleStart: number;
  scaleEnd: number;
}

const CONFETTI_COLORS = [0xff6b57, 0xffd23f, 0x52c45a, 0x4da6ff, 0xff85c0, 0xb388ff];

export class ParticleSystem extends Container {
  private particles: Particle[] = [];

  burst(x: number, y: number, kind: ParticleKind, count = 24): void {
    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      let vx = (Math.random() - 0.5) * 320;
      let vy = -140 - Math.random() * 240;
      let gravity = 520;
      let maxLife = 0.9 + Math.random() * 0.6;
      let rotSpeed = (Math.random() - 0.5) * 10;
      let scaleStart = 1;
      let scaleEnd = 0.25;

      if (kind === 'confetti') {
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        g.roundRect(-6, -4, 12, 8, 2).fill(color);
        vx = (Math.random() - 0.5) * 460;
        vy = -220 - Math.random() * 300;
        gravity = 420;
        maxLife = 1.2 + Math.random() * 0.6;
      } else if (kind === 'coin') {
        g.circle(0, 0, 12).fill(0xffd23f).stroke({ color: 0xc97b00, width: 2.5 });
        g.circle(0, 0, 6).stroke({ color: 0xfff3b0, width: 1.5 });
        vx = (Math.random() - 0.5) * 260;
        vy = -240 - Math.random() * 220;
        gravity = 640;
        maxLife = 1.0 + Math.random() * 0.4;
        scaleEnd = 0.6;
      } else if (kind === 'water') {
        g.ellipse(0, 0, 5, 9).fill(0x5ec8ff);
        g.circle(-1.5, -2, 2).fill({ color: 0xffffff, alpha: 0.7 });
        vx = (Math.random() - 0.5) * 180;
        vy = 60 + Math.random() * 140;
        gravity = 520;
        rotSpeed = 0;
        maxLife = 0.65 + Math.random() * 0.35;
      } else if (kind === 'sparkle') {
        const color = i % 2 === 0 ? 0xffe45e : 0x8ef58c;
        g.star(0, 0, 4, 11, 4).fill(color);
        vx = (Math.random() - 0.5) * 200;
        vy = -80 - Math.random() * 160;
        gravity = 120;
        maxLife = 0.8 + Math.random() * 0.45;
      } else if (kind === 'petal') {
        g.ellipse(0, 0, 7, 4.5).fill(0xffc8dd);
        vx = (Math.random() - 0.5) * 120;
        vy = -40 + Math.random() * 40;
        gravity = 90;
        maxLife = 1.4 + Math.random() * 0.8;
      } else if (kind === 'mist') {
        g.circle(0, 0, 10 + Math.random() * 8).fill({ color: 0xc8f7c5, alpha: 0.65 });
        vx = (Math.random() - 0.5) * 220;
        vy = -40 - Math.random() * 110;
        gravity = -30;
        rotSpeed = 0;
        maxLife = 0.85 + Math.random() * 0.4;
        scaleStart = 0.7;
        scaleEnd = 1.6;
      }

      g.position.set(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 16);
      this.addChild(g);
      this.particles.push({
        gfx: g,
        vx,
        vy,
        gravity,
        rotSpeed,
        life: 0,
        maxLife,
        scaleStart,
        scaleEnd,
      });
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.removeChild(p.gfx);
        p.gfx.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy += p.gravity * dt;
      p.gfx.x += p.vx * dt;
      p.gfx.y += p.vy * dt;
      p.gfx.rotation += p.rotSpeed * dt;
      const sc = p.scaleStart + (p.scaleEnd - p.scaleStart) * t;
      p.gfx.scale.set(sc);
      p.gfx.alpha = 1 - t * t;
    }
  }

  clearAll(): void {
    for (const p of this.particles) {
      this.removeChild(p.gfx);
      p.gfx.destroy();
    }
    this.particles = [];
  }
}
