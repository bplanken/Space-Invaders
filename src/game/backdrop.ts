import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y } from './types';

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  width: number;
  alpha: number;
  layer: 0 | 1 | 2;
  color: string;
}

interface RainSplash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface PatrolCraft {
  x: number;
  y: number;
  vx: number;
  scale: number;
  bobPhase: number;
  strobePhase: number;
}

interface RooftopBeacon {
  x: number;
  y: number;
  phase: number;
  color: string;
}

interface NeonPulse {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  phase: number;
}

// Rooftop ledges where dynamic raindrop splashes pop
const SPLASH_SURFACES: ReadonlyArray<{ x0: number; x1: number; y: number; tint: string }> = [
  { x0: 4, x1: 72, y: 368, tint: '#7cf7ff' },
  { x0: 74, x1: 126, y: 428, tint: '#ff70c8' },
  { x0: 8, x1: 130, y: 504, tint: '#6df9ff' },
  { x0: 676, x1: 732, y: 434, tint: '#ff70c8' },
  { x0: 672, x1: 794, y: 510, tint: '#6df9ff' },
  { x0: 124, x1: 676, y: GROUND_Y, tint: '#6df9ff' },
];

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class CyberpunkBackdrop {
  private staticCanvas: HTMLCanvasElement;
  private rain: RainDrop[] = [];
  private splashes: RainSplash[] = [];
  private embers: Ember[] = [];
  private patrols: PatrolCraft[] = [];
  private beacons: RooftopBeacon[] = [];
  private neonPulses: NeonPulse[] = [];
  private time = 0;
  private stormIntensity = 1; // Scales up gently on higher waves
  private lightningAlpha = 0;
  private nextLightningTimer = 15;

  constructor() {
    this.staticCanvas = document.createElement('canvas');
    this.staticCanvas.width = CANVAS_WIDTH;
    this.staticCanvas.height = CANVAS_HEIGHT;
    this.bakeStaticCity();
    this.initDynamicLayers();
  }

  public setStormIntensity(wave: number): void {
    this.stormIntensity = 1 + Math.min(wave - 1, 7) * 0.14;
  }

  private bakeStaticCity(): void {
    const ctx = this.staticCanvas.getContext('2d');
    if (!ctx) return;
    const rand = createRng(22077);

    // 1. Deep midnight sky transitioning into misty cyan-teal cyberpunk skyline haze
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, '#02050d');
    sky.addColorStop(0.24, '#040c1b');
    sky.addColorStop(0.56, '#092138');
    sky.addColorStop(0.82, '#0c2a44');
    sky.addColorStop(1, '#040914');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Atmospheric misty glow behind the central skyscraper valley
    const horizonGlow = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.68,
      36,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.68,
      480
    );
    horizonGlow.addColorStop(0, 'rgba(0, 195, 235, 0.16)');
    horizonGlow.addColorStop(0.55, 'rgba(20, 72, 124, 0.09)');
    horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Faint upper-sky pinprick stars
    for (let i = 0; i < 52; i++) {
      const sx = Math.floor(rand() * CANVAS_WIDTH);
      const sy = Math.floor(rand() * 200);
      ctx.fillStyle = rand() > 0.65 ? 'rgba(135, 238, 255, 0.48)' : 'rgba(225, 240, 255, 0.34)';
      ctx.fillRect(sx, sy, rand() > 0.85 ? 2 : 1, 1);
    }

    // 2. Far distant megacity skyline silhouettes
    const farTowers = [
      { x: 112, w: 38, h: 268 },
      { x: 154, w: 48, h: 298 },
      { x: 208, w: 36, h: 224 },
      { x: 252, w: 54, h: 252 },
      { x: 312, w: 44, h: 206 },
      { x: 362, w: 58, h: 234 },
      { x: 428, w: 44, h: 198 },
      { x: 480, w: 56, h: 244 },
      { x: 544, w: 42, h: 218 },
      { x: 592, w: 50, h: 278 },
      { x: 646, w: 46, h: 248 },
    ];

    for (const b of farTowers) {
      const topY = CANVAS_HEIGHT - b.h;
      ctx.fillStyle = '#09192b';
      ctx.fillRect(b.x, topY, b.w, b.h);
      ctx.fillRect(b.x + 6, topY - 10, b.w - 12, 10);
      if (rand() > 0.4) {
        const ax = b.x + Math.floor(b.w / 2);
        ctx.fillStyle = '#14304c';
        ctx.fillRect(ax, topY - 28, 2, 18);
      }
      for (let wy = topY + 10; wy < CANVAS_HEIGHT - 80; wy += 8) {
        for (let wx = b.x + 5; wx < b.x + b.w - 6; wx += 7) {
          if (rand() < 0.24) {
            ctx.fillStyle =
              rand() < 0.7 ? 'rgba(85, 224, 255, 0.26)' : 'rgba(255, 196, 102, 0.22)';
            ctx.fillRect(wx, wy, 3, 2);
          }
        }
      }
    }

    // Cyan-indigo mist band across the central skyline
    const mist = ctx.createLinearGradient(0, 350, 0, CANVAS_HEIGHT);
    mist.addColorStop(0, 'rgba(10, 38, 62, 0)');
    mist.addColorStop(0.55, 'rgba(10, 38, 62, 0.36)');
    mist.addColorStop(1, 'rgba(4, 10, 22, 0.78)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 350, CANVAS_WIDTH, CANVAS_HEIGHT - 350);

    // 3. Midground lower towers across the central valley
    const midTowers = [
      { x: 132, w: 46, h: 194 },
      { x: 186, w: 38, h: 168 },
      { x: 234, w: 58, h: 186 },
      { x: 302, w: 44, h: 154 },
      { x: 356, w: 62, h: 174 },
      { x: 428, w: 50, h: 158 },
      { x: 488, w: 56, h: 186 },
      { x: 554, w: 46, h: 164 },
      { x: 608, w: 54, h: 202 },
    ];

    for (const b of midTowers) {
      const topY = CANVAS_HEIGHT - b.h;
      ctx.fillStyle = '#071324';
      ctx.fillRect(b.x, topY, b.w, b.h);
      ctx.fillStyle = '#132a46';
      ctx.fillRect(b.x, topY, b.w, 2);
      for (let wy = topY + 10; wy < CANVAS_HEIGHT - 60; wy += 9) {
        for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 8) {
          if (rand() < 0.28) {
            const pick = rand();
            ctx.fillStyle =
              pick < 0.54
                ? 'rgba(56, 228, 255, 0.36)'
                : pick < 0.84
                  ? 'rgba(255, 190, 92, 0.32)'
                  : 'rgba(255, 76, 178, 0.34)';
            ctx.fillRect(wx, wy, 4, 3);
          }
        }
      }
    }

    // 4. Hero Foreground Left Cyberpunk Skyscraper Cluster (matching Reference Image)
    this.drawHeroBuilding(ctx, 26, 236, 64, 404, rand, '#0c172b', '#1a3052', 'left');
    this.drawHeroBuilding(ctx, 0, 368, 72, 272, rand, '#091222', '#172947', 'left');
    this.drawHeroBuilding(ctx, 74, 428, 54, 212, rand, '#0b1528', '#1a3050', 'left');
    this.drawHeroBuilding(ctx, 0, 504, 134, 136, rand, '#070e1c', '#14253e', 'left');

    // Left rooftop antennas + blinking red spire beacon
    ctx.fillStyle = '#284266';
    ctx.fillRect(54, 188, 2, 48);
    ctx.fillRect(38, 218, 2, 18);
    this.beacons.push({ x: 55, y: 187, phase: 0.4, color: '#ff3b5c' });

    // Left neon signboards (vertical pink + vertical cyan + rooftop holo cyan)
    this.drawNeonSign(ctx, 38, 392, 22, 64, '#ff3b9a', 'vertical');
    this.drawNeonSign(ctx, 82, 360, 20, 56, '#00f2ff', 'vertical');
    this.drawNeonSign(ctx, 82, 510, 40, 30, '#00f2ff', 'holo');
    this.drawNeonSign(ctx, 18, 560, 44, 16, '#ff3b9a', 'horizontal');

    // 5. Hero Foreground Right Cyberpunk Skyscraper Cluster (matching Reference Image)
    this.drawHeroBuilding(ctx, 692, 248, 64, 392, rand, '#0c172b', '#1a3052', 'right');
    this.drawHeroBuilding(ctx, 746, 304, 54, 336, rand, '#091222', '#172947', 'right');
    this.drawHeroBuilding(ctx, 674, 434, 58, 206, rand, '#0a1528', '#1a3050', 'right');
    this.drawHeroBuilding(ctx, 668, 510, 132, 130, rand, '#070e1c', '#14253e', 'right');

    // Right rooftop antennas + beacons
    ctx.fillStyle = '#284266';
    ctx.fillRect(722, 202, 2, 46);
    ctx.fillRect(776, 270, 2, 34);
    this.beacons.push({ x: 723, y: 201, phase: 2.1, color: '#ff3b5c' });
    this.beacons.push({ x: 777, y: 269, phase: 3.9, color: '#00f2ff' });

    // Right glowing neon signs
    this.drawNeonSign(ctx, 692, 314, 10, 62, '#00f2ff', 'vertical');
    this.drawNeonSign(ctx, 722, 486, 30, 32, '#00f2ff', 'holo');
    this.drawNeonSign(ctx, 758, 500, 34, 34, '#ff3b9a', 'horizontal');
    this.drawNeonSign(ctx, 680, 444, 26, 16, '#ff3b9a', 'horizontal');

    // Crisp readability scrims at top HUD and bottom footer
    const bottomScrim = ctx.createLinearGradient(0, 568, 0, CANVAS_HEIGHT);
    bottomScrim.addColorStop(0, 'rgba(3, 6, 14, 0)');
    bottomScrim.addColorStop(0.55, 'rgba(3, 6, 14, 0.8)');
    bottomScrim.addColorStop(1, 'rgba(2, 4, 10, 0.95)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 568, CANVAS_WIDTH, CANVAS_HEIGHT - 568);

    const topScrim = ctx.createLinearGradient(0, 0, 0, 74);
    topScrim.addColorStop(0, 'rgba(2, 5, 13, 0.9)');
    topScrim.addColorStop(1, 'rgba(2, 5, 13, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 74);
  }

  private drawHeroBuilding(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    rand: () => number,
    bodyColor: string,
    trimColor: string,
    side: 'left' | 'right'
  ): void {
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x, y, w, h);

    // Crisp rim highlights facing center glow
    ctx.fillStyle = trimColor;
    ctx.fillRect(x, y, w, 3);
    if (side === 'left') {
      ctx.fillRect(x + w - 2, y, 2, h);
    } else {
      ctx.fillRect(x, y, 2, h);
    }

    for (let wy = y + 10; wy < CANVAS_HEIGHT - 50; wy += 9) {
      for (let wx = x + 6; wx < x + w - 9; wx += 8) {
        if (rand() < 0.44) {
          const pick = rand();
          if (pick < 0.48) {
            ctx.fillStyle = 'rgba(72, 236, 255, 0.68)';
          } else if (pick < 0.82) {
            ctx.fillStyle = 'rgba(255, 188, 82, 0.72)';
          } else {
            ctx.fillStyle = 'rgba(255, 76, 178, 0.6)';
          }
          ctx.fillRect(wx, wy, 4, 3);
        }
      }
    }
  }

  private drawNeonSign(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    style: 'vertical' | 'horizontal' | 'holo'
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 14, 28, 0.92)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    ctx.fillStyle = color;
    if (style === 'vertical') {
      for (let gy = y + 7; gy < y + h - 7; gy += 9) {
        ctx.fillRect(x + 4, gy, Math.max(2, w - 8), 2);
        if (w > 12) {
          ctx.fillRect(x + 6, gy + 3, Math.max(3, w - 12), 2);
        }
      }
    } else if (style === 'holo') {
      // Cyberpunk geometric prism glyph inside glowing cyan holo-billboard
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.35, y + 6);
      ctx.lineTo(x + w * 0.55, y + h - 6);
      ctx.lineTo(x + w * 0.16, y + h - 6);
      ctx.closePath();
      ctx.stroke();
      ctx.fillRect(x + w * 0.62, y + 7, w * 0.26, 2);
      ctx.fillRect(x + w * 0.62, y + 13, w * 0.22, 2);
      ctx.fillRect(x + w * 0.62, y + 19, w * 0.26, 2);
    } else {
      ctx.fillRect(x + 5, y + 6, w - 10, 2);
      ctx.fillRect(x + 5, y + 11, Math.max(6, w - 16), 2);
      if (h > 22) {
        ctx.fillRect(x + 5, y + 17, w - 12, 2);
        ctx.fillRect(x + 5, y + 23, Math.max(6, w - 18), 2);
      }
    }
    ctx.restore();

    this.neonPulses.push({ x, y, w, h, color, phase: (x + y) * 0.03 });
  }

  private createRainDrop(layer: 0 | 1 | 2, randomY: boolean): RainDrop {
    const x = Math.random() * (CANVAS_WIDTH + 220);
    const y = randomY ? Math.random() * CANVAS_HEIGHT : -30 - Math.random() * 80;
    const isNearPinkSign = x < 95 || x > 710;
    const tintPick = Math.random();

    if (layer === 0) {
      // Far atmospheric drizzle
      return {
        x,
        y,
        length: 10 + Math.random() * 12,
        speed: 220 + Math.random() * 90,
        width: 1,
        alpha: 0.08 + Math.random() * 0.1,
        layer,
        color: '#8ad8ff',
      };
    } else if (layer === 1) {
      // Midground slanted raindrops catching neon glow
      return {
        x,
        y,
        length: 16 + Math.random() * 18,
        speed: 350 + Math.random() * 140,
        width: 1.2,
        alpha: 0.16 + Math.random() * 0.16,
        layer,
        color: isNearPinkSign && tintPick < 0.35 ? '#ff7fd4' : '#9ee8ff',
      };
    } else {
      // Foreground dynamic hero raindrops with crisp droplet heads
      return {
        x,
        y,
        length: 24 + Math.random() * 24,
        speed: 520 + Math.random() * 170,
        width: 1.6,
        alpha: 0.24 + Math.random() * 0.22,
        layer,
        color: isNearPinkSign && tintPick < 0.3 ? '#ff9ee2' : '#ccf6ff',
      };
    }
  }

  private initDynamicLayers(): void {
    // 3 depth layers of dynamic raindrops (150 total for lush rainy atmosphere!)
    this.rain = [];
    for (let i = 0; i < 62; i++) this.rain.push(this.createRainDrop(0, true));
    for (let i = 0; i < 58; i++) this.rain.push(this.createRainDrop(1, true));
    for (let i = 0; i < 34; i++) this.rain.push(this.createRainDrop(2, true));

    // Rising warm orange embers from lower cityscape
    this.embers = [];
    for (let i = 0; i < 30; i++) {
      this.embers.push({
        x: Math.random() * CANVAS_WIDTH,
        y: 410 + Math.random() * 230,
        vx: -14 - Math.random() * 26,
        vy: -24 - Math.random() * 44,
        size: 1.5 + Math.random() * 2.1,
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Distant hovering patrol craft cruising through the rain
    this.patrols = [
      { x: 96, y: 122, vx: 19, scale: 1, bobPhase: 0.5, strobePhase: 0 },
      { x: 716, y: 192, vx: -16, scale: 0.86, bobPhase: 2.3, strobePhase: 1.7 },
    ];
  }

  public update(dt: number): void {
    this.time += dt;

    // Subtle distant atmospheric skyline sheet-lightning flicker
    if (this.lightningAlpha > 0) {
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 2.4);
    } else {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.lightningAlpha = 0.14;
        this.nextLightningTimer = 14 + Math.random() * 11;
      }
    }

    // Dynamic diagonal raindrops + rooftop / baseline splash spawns
    const speedMult = this.stormIntensity;
    for (const drop of this.rain) {
      const prevY = drop.y;
      drop.x -= drop.speed * 0.28 * speedMult * dt;
      drop.y += drop.speed * speedMult * dt;

      // Spawn subtle droplet splashes when mid/foreground drops strike rooftops or the cyan baseline
      if (drop.layer >= 1 && this.splashes.length < 28 && Math.random() < 0.22) {
        for (const surf of SPLASH_SURFACES) {
          if (
            prevY <= surf.y &&
            drop.y >= surf.y &&
            drop.x >= surf.x0 &&
            drop.x <= surf.x1
          ) {
            this.splashes.push({
              x: drop.x,
              y: surf.y,
              life: 0.18,
              maxLife: 0.18,
              color: surf.tint,
            });
            break;
          }
        }
      }

      if (drop.y > CANVAS_HEIGHT + 30 || drop.x < -40) {
        const fresh = this.createRainDrop(drop.layer, false);
        drop.x = fresh.x;
        drop.y = fresh.y;
        drop.color = fresh.color;
      }
    }

    // Update raindrop splashes
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      this.splashes[i].life -= dt;
      if (this.splashes[i].life <= 0) {
        this.splashes.splice(i, 1);
      }
    }

    // Rising glowing embers
    for (const e of this.embers) {
      e.phase += dt * 3;
      e.x += (e.vx + Math.sin(e.phase) * 8) * dt;
      e.y += e.vy * dt;
      if (e.y < 360 || e.x < -10) {
        e.x = Math.random() * (CANVAS_WIDTH + 40);
        e.y = CANVAS_HEIGHT - 6 + Math.random() * 24;
      }
    }

    // Hovering patrol craft
    for (const p of this.patrols) {
      p.x += p.vx * dt;
      p.bobPhase += dt * 1.8;
      p.strobePhase += dt * 5.2;
      if (p.vx > 0 && p.x > CANVAS_WIDTH + 60) {
        p.x = -60;
        p.y = 108 + Math.random() * 88;
      } else if (p.vx < 0 && p.x < -60) {
        p.x = CANVAS_WIDTH + 60;
        p.y = 114 + Math.random() * 88;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    // 1. Pre-baked cyberpunk city skyline
    ctx.drawImage(this.staticCanvas, 0, 0);

    // 2. Subtle distant cloud lightning illumination behind skyline
    if (this.lightningAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = this.lightningAlpha;
      const flash = ctx.createLinearGradient(0, 0, 0, 360);
      flash.addColorStop(0, '#72e8ff');
      flash.addColorStop(1, 'rgba(114, 232, 255, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 360);
      ctx.restore();
    }

    // 3. Pulsing neon sign atmospheric glow
    for (const sign of this.neonPulses) {
      const pulse = 0.06 + 0.065 * Math.sin(this.time * 2.6 + sign.phase);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = sign.color;
      ctx.fillRect(sign.x - 5, sign.y - 5, sign.w + 10, sign.h + 10);
      ctx.restore();
    }

    // 4. Blinking rooftop spire beacons
    for (const b of this.beacons) {
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 3.2 + b.phase));
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 9;
      ctx.fillRect(b.x - 1, b.y - 1, 3, 3);
      ctx.restore();
    }

    // 5. Distant hovering patrol craft
    for (const p of this.patrols) {
      this.renderPatrolCraft(ctx, p);
    }

    // 6. Multi-layer dynamic diagonal raindrops
    ctx.save();
    for (const drop of this.rain) {
      const endX = drop.x - drop.length * 0.28;
      const endY = drop.y + drop.length;

      ctx.globalAlpha = drop.alpha;
      ctx.strokeStyle = drop.color;
      ctx.lineWidth = drop.width;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Crisp bright droplet tip on foreground raindrops
      if (drop.layer === 2) {
        ctx.globalAlpha = Math.min(0.85, drop.alpha * 1.9);
        ctx.fillStyle = '#e8ffff';
        ctx.fillRect(Math.round(endX - 0.8), Math.round(endY - 1), 2, 2.5);
      }
    }
    ctx.restore();

    // 7. Rooftop & baseline raindrop splashes
    ctx.save();
    for (const s of this.splashes) {
      const prog = 1 - s.life / s.maxLife;
      const spread = 2 + prog * 6;
      const lift = Math.sin(prog * Math.PI) * 4;
      ctx.globalAlpha = (1 - prog) * 0.72;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x - spread), Math.round(s.y - lift), 2, 2);
      ctx.fillRect(Math.round(s.x + spread), Math.round(s.y - lift), 2, 2);
      ctx.fillRect(Math.round(s.x - spread * 0.6), Math.round(s.y - 1), Math.round(spread * 1.2), 1);
    }
    ctx.restore();

    // 8. Rising glowing orange-red embers
    ctx.save();
    for (const e of this.embers) {
      const fade = Math.max(0, Math.min(1, (e.y - 360) / 140));
      ctx.globalAlpha = e.alpha * fade;
      ctx.fillStyle = '#ff7d30';
      ctx.shadowColor = '#ff5100';
      ctx.shadowBlur = 7;
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size + 1.5, e.size);
    }
    ctx.restore();
  }

  private renderPatrolCraft(ctx: CanvasRenderingContext2D, p: PatrolCraft): void {
    const bobY = Math.sin(p.bobPhase) * 2.5;
    const x = Math.round(p.x);
    const y = Math.round(p.y + bobY);
    const dir = p.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * p.scale, p.scale);

    // Soft cyan thruster wake trailing behind
    const trail = ctx.createLinearGradient(-46, 0, -14, 0);
    trail.addColorStop(0, 'rgba(0, 236, 255, 0)');
    trail.addColorStop(1, 'rgba(0, 236, 255, 0.42)');
    ctx.fillStyle = trail;
    ctx.fillRect(-46, -2, 32, 5);

    // Sleek dark metallic patrol cruiser fuselage
    ctx.fillStyle = '#1d2b3e';
    ctx.fillRect(-16, -3, 32, 6);
    ctx.fillStyle = '#364c69';
    ctx.fillRect(-10, -6, 18, 4);
    ctx.fillStyle = '#58f8ff';
    ctx.fillRect(2, -5, 7, 2);

    // Cyan under-thruster glow pads
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#00f6ff';
    ctx.fillRect(-12, 3, 6, 2);
    ctx.fillRect(6, 3, 6, 2);

    // Alternating red/cyan patrol beacon
    const redOn = Math.sin(p.strobePhase) > 0;
    ctx.fillStyle = redOn ? '#ff3366' : '#00f6ff';
    ctx.shadowColor = ctx.fillStyle;
    ctx.fillRect(-2, -7, 3, 2);

    ctx.restore();
  }
}
