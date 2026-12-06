import { EnemyProjectileKind, InvaderSpriteKind, ShipTier } from './types';

export type SpriteMatrix = readonly string[];

// Rows 0 & 1 — Pink/Magenta Horned Invader (11x8, 2 frames)
export const TOP_PINK_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '..1.....1..',
    '...1...1...',
    '..1111111..',
    '.11.111.11.',
    '11111111111',
    '1.1111111.1',
    '1.1.....1.1',
    '...11.11...',
  ],
  [
    '..1.....1..',
    '1..1...1..1',
    '1.1111111.1',
    '111.111.111',
    '11111111111',
    '.111111111.',
    '..1.....1..',
    '.1.......1.',
  ],
];

// Row 2 — Middle Neon Green Invader (11x8, 2 frames)
export const MID_GREEN_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '...11111...',
    '..1111111..',
    '.111111111.',
    '11.11.11.11',
    '11111111111',
    '..11...11..',
    '.11.111.11.',
    '11.......11',
  ],
  [
    '...11111...',
    '..1111111..',
    '.111111111.',
    '11.11.11.11',
    '11111111111',
    '.111...111.',
    '11..111..11',
    '..11...11..',
  ],
];

// Row 3 — 4th Row Neon Purple Invader (11x8, 2 frames)
export const LOWER_PURPLE_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '.1.......1.',
    '..1.111.1..',
    '.111111111.',
    '11.11111.11',
    '11111111111',
    '1.1111111.1',
    '..1..1..1..',
    '.11.....11.',
  ],
  [
    '..1.....1..',
    '.11.111.11.',
    '11111111111',
    '11.11111.11',
    '11111111111',
    '.1.11111.1.',
    '.1..1.1..1.',
    '1.........1',
  ],
];

// Row 4 — Bottom Row Neon Orange Invader (12x8, 2 frames)
export const BOTTOM_ORANGE_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '....1111....',
    '.1111111111.',
    '111111111111',
    '111..11..111',
    '111111111111',
    '...11..11...',
    '..11.11.11..',
    '11........11',
  ],
  [
    '....1111....',
    '.1111111111.',
    '111111111111',
    '111..11..111',
    '111111111111',
    '..111..111..',
    '.11..11..11.',
    '..11....11..',
  ],
];

// Wave 2+ Armored Cyber-Elite Commander (12x8, 2 HP, 60 pts)
export const ELITE_ARMORED_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '..11....11..',
    '.1111111111.',
    '111111111111',
    '11.11..11.11',
    '111111111111',
    '1.11111111.1',
    '1..11..11..1',
    '..11....11..',
  ],
  [
    '..11....11..',
    '111111111111',
    '111111111111',
    '11.11..11.11',
    '111111111111',
    '.1111111111.',
    '.1..1111..1.',
    '1..........1',
  ],
];

// Wave 3+ Crimson Phantom Sniper (11x8, 1 HP, 50 pts — fires forked lightning)
export const SNIPER_CRIMSON_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '....111....',
    '..1111111..',
    '11111111111',
    '11.11111.11',
    '1.111.111.1',
    '1..11111..1',
    '.1..1.1..1.',
    '..1.....1..',
  ],
  [
    '....111....',
    '.111111111.',
    '11111111111',
    '11.11111.11',
    '.1111.1111.',
    '..1111111..',
    '.1.1...1.1.',
    '1.........1',
  ],
];

export const INVADER_SPRITES: Record<InvaderSpriteKind, readonly [SpriteMatrix, SpriteMatrix]> = {
  TOP_PINK: TOP_PINK_FRAMES,
  MID_GREEN: MID_GREEN_FRAMES,
  LOWER_PURPLE: LOWER_PURPLE_FRAMES,
  BOTTOM_ORANGE: BOTTOM_ORANGE_FRAMES,
  ELITE_ARMORED: ELITE_ARMORED_FRAMES,
  SNIPER_CRIMSON: SNIPER_CRIMSON_FRAMES,
};

export interface AlienArchetype {
  spriteKind: InvaderSpriteKind;
  points: number;
  hp: number;
  topColor: string;
  bottomColor: string;
  glowColor: string;
}

export const ALIEN_ARCHETYPES: Record<InvaderSpriteKind, AlienArchetype> = {
  TOP_PINK: {
    spriteKind: 'TOP_PINK',
    points: 30,
    hp: 3,
    topColor: '#ff9be5',
    bottomColor: '#ff2b97',
    glowColor: 'rgba(255, 43, 151, 0.6)',
  },
  MID_GREEN: {
    spriteKind: 'MID_GREEN',
    points: 20,
    hp: 3,
    topColor: '#90ff75',
    bottomColor: '#00dfa2',
    glowColor: 'rgba(0, 232, 165, 0.58)',
  },
  LOWER_PURPLE: {
    spriteKind: 'LOWER_PURPLE',
    points: 15,
    hp: 2,
    topColor: '#dfa8ff',
    bottomColor: '#7c3aed',
    glowColor: 'rgba(155, 81, 255, 0.6)',
  },
  BOTTOM_ORANGE: {
    spriteKind: 'BOTTOM_ORANGE',
    points: 10,
    hp: 1,
    topColor: '#ffd46e',
    bottomColor: '#ff5d38',
    glowColor: 'rgba(255, 108, 56, 0.58)',
  },
  ELITE_ARMORED: {
    spriteKind: 'ELITE_ARMORED',
    points: 60,
    hp: 10,
    topColor: '#fff08a',
    bottomColor: '#00ecff',
    glowColor: 'rgba(0, 236, 255, 0.65)',
  },
  SNIPER_CRIMSON: {
    spriteKind: 'SNIPER_CRIMSON',
    points: 50,
    hp: 4,
    topColor: '#ff7b9c',
    bottomColor: '#ff1268',
    glowColor: 'rgba(255, 18, 104, 0.68)',
  },
};

// Classic Green Mini Life-Ship Sprite for bottom CRT HUD (11x7)
export const MINI_LIFE_SHIP_SPRITE: SpriteMatrix = [
  '.....1.....',
  '....111....',
  '...11111...',
  '.111111111.',
  '11111111111',
  '11111111111',
  '11111111111',
];

// Player Explosion (15x8, 2 frames)
export const PLAYER_EXPLOSION_FRAMES: readonly [SpriteMatrix, SpriteMatrix] = [
  [
    '.1....1...1....',
    '...1...1....1..',
    '.1..111.11...1.',
    '...11111111....',
    '1.1111111111.1.',
    '..1111111111...',
    '.1.11111111.1..',
    '1...111111...1.',
  ],
  [
    '...1....1..1...',
    '1....1....1...1',
    '..1.11.111..1..',
    '.1.111111111...',
    '...11111111.1..',
    '1.1111111111..1',
    '...11111111....',
    '.1..11..11..1..',
  ],
];

// Invader Explosion Burst (13x8)
export const INVADER_EXPLOSION_SPRITE: SpriteMatrix = [
  '....1...1....',
  '.1...1.1...1.',
  '..1.......1..',
  '...1.....1...',
  '11.........11',
  '...1.....1...',
  '..1..1.1..1..',
  '.1..1...1..1.',
];

export const COLORS = {
  cyan: '#00f6ff',
  cyanGlow: 'rgba(0, 246, 255, 0.72)',
  magenta: '#ff38b8',
  magentaGlow: 'rgba(255, 56, 184, 0.75)',
  greenLife: '#4dff6b',
};

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  matrix: SpriteMatrix,
  x: number,
  y: number,
  pixelSize: number,
  color: string,
  glowColor?: string,
  glowBlur = 8
): void {
  const startX = Math.round(x);
  const startY = Math.round(y);

  ctx.save();
  ctx.fillStyle = color;
  if (glowColor && glowBlur > 0) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;
  }

  for (let row = 0; row < matrix.length; row++) {
    const line = matrix[row];
    let runStart = -1;
    for (let col = 0; col <= line.length; col++) {
      const filled = col < line.length && line[col] === '1';
      if (filled && runStart === -1) {
        runStart = col;
      } else if (!filled && runStart !== -1) {
        ctx.fillRect(
          startX + runStart * pixelSize,
          startY + row * pixelSize,
          (col - runStart) * pixelSize,
          pixelSize
        );
        runStart = -1;
      }
    }
  }

  ctx.restore();
}

/**
 * High-craft pixel-shaded neon gradient sprite renderer with subtle top specular bevel
 * and optional hit-flash / armored energy shell indicator.
 */
export function drawGradientSprite(
  ctx: CanvasRenderingContext2D,
  matrix: SpriteMatrix,
  x: number,
  y: number,
  pixelSize: number,
  topColor: string,
  bottomColor: string,
  glowColor: string,
  hitFlash = false,
  hp = 1,
  maxHp = 1
): void {
  const startX = Math.round(x);
  const startY = Math.round(y);
  const width = matrix[0].length * pixelSize;
  const height = matrix.length * pixelSize;

  ctx.save();

  if (hitFlash) {
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;
  } else {
    const grad = ctx.createLinearGradient(0, startY, 0, startY + height);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = maxHp >= 10 ? 14 : 10;
  }

  for (let row = 0; row < matrix.length; row++) {
    const line = matrix[row];
    let runStart = -1;
    for (let col = 0; col <= line.length; col++) {
      const filled = col < line.length && line[col] === '1';
      if (filled && runStart === -1) {
        runStart = col;
      } else if (!filled && runStart !== -1) {
        ctx.fillRect(
          startX + runStart * pixelSize,
          startY + row * pixelSize,
          (col - runStart) * pixelSize,
          pixelSize
        );
        runStart = -1;
      }
    }
  }

  // Crisp 1px top-edge specular pixel bevel for 16-bit cyberpunk depth
  if (!hitFlash) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (let row = 0; row < matrix.length; row++) {
      const line = matrix[row];
      const above = row > 0 ? matrix[row - 1] : null;
      for (let col = 0; col < line.length; col++) {
        if (line[col] === '1' && (!above || above[col] !== '1')) {
          ctx.fillRect(startX + col * pixelSize, startY + row * pixelSize, pixelSize, 1);
        }
      }
    }
  }

  // Compact neon HP bar above damaged multi-hit aliens (and always on 10-HP Armored Elites)
  if (!hitFlash && maxHp > 1 && (hp < maxHp || maxHp >= 10)) {
    const barW = Math.max(24, width - 4);
    const barH = 3;
    const barX = Math.round(startX + (width - barW) / 2);
    const barY = startY - 6;
    const ratio = Math.max(0, Math.min(1, hp / maxHp));

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(4, 9, 20, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    ctx.fillStyle = ratio > 0.5 ? topColor : ratio > 0.25 ? '#ffd46e' : '#ff3b5c';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 6;
    ctx.fillRect(barX, barY, Math.max(2, Math.round(barW * ratio)), barH);
  }

  ctx.restore();
}

/**
 * Sleek metallic purple/cyan Mystery UFO matching Reference Image 1
 */
export function drawCyberUfo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  time: number
): void {
  const cx = Math.round(x + width / 2);
  const cy = Math.round(y + height / 2);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 240, 255, 0.58)';
  ctx.shadowBlur = 14;

  // Lower landing fins
  ctx.fillStyle = '#9b35d6';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 7);
  ctx.lineTo(cx - 27, cy + 16);
  ctx.lineTo(cx - 22, cy + 16);
  ctx.lineTo(cx - 14, cy + 8);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 20, cy + 7);
  ctx.lineTo(cx + 27, cy + 16);
  ctx.lineTo(cx + 22, cy + 16);
  ctx.lineTo(cx + 14, cy + 8);
  ctx.closePath();
  ctx.fill();

  // Glowing cyan underside core
  ctx.fillStyle = '#58f8ff';
  ctx.shadowColor = '#00f6ff';
  ctx.shadowBlur = 13;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 9, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Metallic violet-purple saucer body
  const hullGrad = ctx.createLinearGradient(cx, cy - 8, cx, cy + 10);
  hullGrad.addColorStop(0, '#c675ff');
  hullGrad.addColorStop(0.45, '#6b28b5');
  hullGrad.addColorStop(1, '#2f1458');
  ctx.fillStyle = hullGrad;
  ctx.shadowColor = 'rgba(192, 107, 255, 0.65)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, width * 0.5, height * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing magenta rim ring
  ctx.strokeStyle = '#ff4fd8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, width * 0.48, height * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing cyan upper glass dome
  const domeGrad = ctx.createLinearGradient(cx, cy - 15, cx, cy - 1);
  domeGrad.addColorStop(0, '#d8ffff');
  domeGrad.addColorStop(0.55, '#00e5ff');
  domeGrad.addColorStop(1, '#124e78');
  ctx.fillStyle = domeGrad;
  ctx.shadowColor = '#00f6ff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 5, 16, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Specular highlight arc on dome
  ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
  ctx.fillRect(cx - 7, cy - 11, 10, 2);

  // Chasing cyan/magenta rim pips
  const pipCount = 7;
  const phase = Math.floor(time * 9);
  for (let i = 0; i < pipCount; i++) {
    const t = (i / (pipCount - 1)) * 2 - 1;
    const px = cx + t * (width * 0.39);
    const py = cy + 1 + (1 - t * t) * 2.5;
    const isCyan = (i + phase) % 2 === 0;
    ctx.fillStyle = isCyan ? '#7bf9ff' : '#ff5be0';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 6;
    ctx.fillRect(Math.round(px - 2), Math.round(py - 1), 4, 2.5);
  }

  ctx.restore();
}

export function getDreadnoughtDronePositions(
  shipCenterX: number,
  shipBottomY: number,
  time: number
): [{ x: number; y: number }, { x: number; y: number }] {
  const bobL = Math.sin(time * 4.2) * 3.5;
  const bobR = Math.sin(time * 4.2 + Math.PI * 0.7) * 3.5;
  return [
    { x: shipCenterX - 42, y: shipBottomY - 46 + bobL },
    { x: shipCenterX + 42, y: shipBottomY - 46 + bobR },
  ];
}

function drawThrusterFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  baseLen: number,
  time: number,
  seed: number
): void {
  const flicker = 0.78 + 0.32 * Math.sin(time * 38 + seed);
  const len = baseLen * flicker;

  ctx.save();
  ctx.shadowColor = '#00f6ff';
  ctx.shadowBlur = 11;

  ctx.fillStyle = '#00d9ff';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x, y + len);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ebffff';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.28, y);
  ctx.lineTo(x + w * 0.28, y);
  ctx.lineTo(x, y + len * 0.58);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Multi-ray cyan plasma muzzle starburst matching the firing plumes in the reference image!
 */
function drawMuzzleFlare(ctx: CanvasRenderingContext2D, x: number, y: number, intensity: number): void {
  if (intensity <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, intensity * 1.45);
  ctx.shadowColor = '#00f6ff';
  ctx.shadowBlur = 14;

  // Vertical bright cyan-white plasma jet
  ctx.fillStyle = '#7bf9ff';
  ctx.beginPath();
  ctx.moveTo(x - 4 * intensity, y + 2);
  ctx.lineTo(x + 4 * intensity, y + 2);
  ctx.lineTo(x, y - 24 * intensity);
  ctx.closePath();
  ctx.fill();

  // Radial starburst spikes
  ctx.strokeStyle = '#e0ffff';
  ctx.lineWidth = 1.4;
  for (const angle of [-2.4, -2.0, -1.57, -1.14, -0.74]) {
    const r = (angle === -1.57 ? 20 : 11) * intensity;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    ctx.stroke();
  }

  // Hot white muzzle core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y - 1, 3.2 * intensity, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoreCockpitAndBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  badgeY: number,
  cockpitY: number,
  scale = 1
): void {
  ctx.save();

  ctx.fillStyle = '#181e2c';
  ctx.strokeStyle = '#c84bff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cockpitY - 12 * scale);
  ctx.lineTo(cx + 5.5 * scale, cockpitY - 3 * scale);
  ctx.lineTo(cx + 4.5 * scale, cockpitY + 6 * scale);
  ctx.lineTo(cx - 4.5 * scale, cockpitY + 6 * scale);
  ctx.lineTo(cx - 5.5 * scale, cockpitY - 3 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const glass = ctx.createLinearGradient(cx, cockpitY - 10 * scale, cx, cockpitY + 4 * scale);
  glass.addColorStop(0, '#5ef8ff');
  glass.addColorStop(0.55, '#1b6d96');
  glass.addColorStop(1, '#121c2d');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx, cockpitY - 9.5 * scale);
  ctx.lineTo(cx + 3.8 * scale, cockpitY - 2.5 * scale);
  ctx.lineTo(cx + 3 * scale, cockpitY + 3 * scale);
  ctx.lineTo(cx - 3 * scale, cockpitY + 3 * scale);
  ctx.lineTo(cx - 3.8 * scale, cockpitY - 2.5 * scale);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e066ff';
  ctx.fillRect(cx - 3 * scale, cockpitY + 2 * scale, 6 * scale, 1.3);
  ctx.fillRect(cx - 2.2 * scale, cockpitY + 4.5 * scale, 4.4 * scale, 1.2);

  ctx.font = `700 ${Math.round(9.5 * scale)}px "Silkscreen", "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7bf9ff';
  ctx.shadowColor = '#00f6ff';
  ctx.shadowBlur = 7;
  ctx.fillText('22', cx, badgeY);

  ctx.restore();
}

export function drawCyberShip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  bottomY: number,
  tier: ShipTier,
  time: number,
  muzzleFlash = 0,
  shieldReady = false,
  shieldCharge = 1
): void {
  ctx.save();
  const x = Math.round(cx);
  const y = Math.round(bottomY);

  const fillMetalPoly = (
    pts: Array<[number, number]>,
    topHex: string,
    botHex: string,
    strokeHex = '#111622'
  ) => {
    const grad = ctx.createLinearGradient(x, y - 56, x, y + 4);
    grad.addColorStop(0, topHex);
    grad.addColorStop(1, botHex);
    ctx.fillStyle = grad;
    ctx.strokeStyle = strokeHex;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px, y + py);
      else ctx.lineTo(x + px, y + py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const drawVerticalCannon = (ox: number, topY: number, len: number, width = 4, accent = '#e04cff') => {
    ctx.fillStyle = '#252e40';
    ctx.strokeStyle = '#0f1420';
    ctx.lineWidth = 1;
    ctx.fillRect(x + ox - width / 2, y + topY, width, len);
    ctx.strokeRect(x + ox - width / 2, y + topY, width, len);
    ctx.fillStyle = '#7a8ba8';
    ctx.fillRect(x + ox - width / 2 + 1, y + topY + 2, 1.2, len - 4);
    ctx.fillStyle = accent;
    ctx.fillRect(x + ox - width / 2, y + topY + 3, width, 2);
    ctx.fillRect(x + ox - width / 2, y + topY + Math.min(len - 4, 9), width, 2);
    ctx.fillStyle = '#6df9ff';
    ctx.fillRect(x + ox - width / 2 + 0.5, y + topY - 1, width - 1, 2);
  };

  if (tier === 1) {
    drawThrusterFlame(ctx, x - 6, y + 1, 5, 11, time, 0);
    drawThrusterFlame(ctx, x + 6, y + 1, 5, 11, time, 1.7);

    drawVerticalCannon(0, -45, 14, 4.5, '#c84bff');
    drawMuzzleFlare(ctx, x, y - 46, muzzleFlash);

    fillMetalPoly(
      [
        [0, -34],
        [9, -20],
        [22, -4],
        [22, 2],
        [11, -3],
        [8, 3],
        [-8, 3],
        [-11, -3],
        [-22, 2],
        [-22, -4],
        [-9, -20],
      ],
      '#647491',
      '#2a3345'
    );

    fillMetalPoly(
      [
        [0, -35],
        [8, -19],
        [8, 1],
        [-8, 1],
        [-8, -19],
      ],
      '#7b8da8',
      '#39445b'
    );

    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(x - 20, y - 5, 2, 5);
    ctx.fillRect(x + 18, y - 5, 2, 5);

    drawCoreCockpitAndBadge(ctx, x, y - 8, y - 22, 0.92);
  } else if (tier === 2) {
    drawThrusterFlame(ctx, x, y + 3, 8, 16, time, 0.4);

    drawVerticalCannon(-15, -45, 24, 4.5, '#ff4fd8');
    drawVerticalCannon(15, -45, 24, 4.5, '#ff4fd8');
    drawMuzzleFlare(ctx, x - 15, y - 46, muzzleFlash);
    drawMuzzleFlare(ctx, x + 15, y - 46, muzzleFlash);

    fillMetalPoly(
      [
        [-8, -4],
        [-16, 4],
        [-13, 6],
        [-4, 2],
        [4, 2],
        [13, 6],
        [16, 4],
        [8, -4],
      ],
      '#586782',
      '#252e40'
    );

    fillMetalPoly(
      [
        [0, -38],
        [9, -30],
        [12, -16],
        [26, -3],
        [26, 3],
        [14, -2],
        [9, 4],
        [-9, 4],
        [-14, -2],
        [-26, 3],
        [-26, -3],
        [-12, -16],
        [-9, -30],
      ],
      '#687996',
      '#293346'
    );

    fillMetalPoly(
      [
        [-4, -39],
        [4, -39],
        [9, -22],
        [9, 2],
        [-9, 2],
        [-9, -22],
      ],
      '#8496b5',
      '#39455c'
    );

    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(x - 25, y - 10, 2, 7);
    ctx.fillRect(x + 23, y - 10, 2, 7);
    ctx.fillRect(x - 11, y - 12, 2, 7);
    ctx.fillRect(x + 9, y - 12, 2, 7);

    drawCoreCockpitAndBadge(ctx, x, y - 10, y - 25, 0.96);
  } else if (tier === 3) {
    drawThrusterFlame(ctx, x - 7, y + 3, 6.5, 15, time, 0.2);
    drawThrusterFlame(ctx, x + 7, y + 3, 6.5, 15, time, 2.2);

    drawVerticalCannon(0, -49, 17, 6, '#c84bff');
    drawVerticalCannon(-17, -43, 21, 5.5, '#ff4fd8');
    drawVerticalCannon(17, -43, 21, 5.5, '#ff4fd8');
    drawMuzzleFlare(ctx, x, y - 50, muzzleFlash);
    drawMuzzleFlare(ctx, x - 17, y - 44, muzzleFlash);
    drawMuzzleFlare(ctx, x + 17, y - 44, muzzleFlash);

    fillMetalPoly(
      [
        [-10, -2],
        [-20, 6],
        [-16, 8],
        [-6, 3],
        [6, 3],
        [16, 8],
        [20, 6],
        [10, -2],
      ],
      '#586782',
      '#242d3e'
    );

    fillMetalPoly(
      [
        [0, -40],
        [11, -24],
        [29, -8],
        [29, 2],
        [17, -2],
        [11, 5],
        [-11, 5],
        [-17, -2],
        [-29, 2],
        [-29, -8],
        [-11, -24],
      ],
      '#6c7e9c',
      '#293347'
    );

    fillMetalPoly(
      [
        [-5, -40],
        [5, -40],
        [10, -20],
        [10, 3],
        [-10, 3],
        [-10, -20],
      ],
      '#889ab8',
      '#3a465e'
    );

    ctx.save();
    ctx.fillStyle = '#5ef8ff';
    ctx.shadowColor = '#00f6ff';
    ctx.shadowBlur = 10;
    for (const side of [-1, 1]) {
      const nx = x + side * 19;
      const ny = y - 8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = nx + Math.cos(a) * 4.5;
        const py = ny + Math.sin(a) * 4.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(x - 28, y - 14, 2, 7);
    ctx.fillRect(x + 26, y - 14, 2, 7);

    drawCoreCockpitAndBadge(ctx, x, y - 11, y - 26, 1.0);
  } else if (tier === 4) {
    drawThrusterFlame(ctx, x - 9, y + 4, 8, 19, time, 0.3);
    drawThrusterFlame(ctx, x + 9, y + 4, 8, 19, time, 1.9);
    drawThrusterFlame(ctx, x - 24, y + 1, 5.5, 13, time, 3.1);
    drawThrusterFlame(ctx, x + 24, y + 1, 5.5, 13, time, 4.4);

    drawVerticalCannon(-15, -48, 25, 5, '#e04cff');
    drawVerticalCannon(15, -48, 25, 5, '#e04cff');
    drawVerticalCannon(-25, -42, 22, 4.5, '#ff4fd8');
    drawVerticalCannon(25, -42, 22, 4.5, '#ff4fd8');
    drawMuzzleFlare(ctx, x - 15, y - 49, muzzleFlash);
    drawMuzzleFlare(ctx, x + 15, y - 49, muzzleFlash);
    drawMuzzleFlare(ctx, x - 25, y - 43, muzzleFlash);
    drawMuzzleFlare(ctx, x + 25, y - 43, muzzleFlash);

    fillMetalPoly(
      [
        [-13, -4],
        [-24, 6],
        [-20, 8],
        [-8, 3],
        [8, 3],
        [20, 8],
        [24, 6],
        [13, -4],
      ],
      '#5b6c87',
      '#242d3e'
    );

    fillMetalPoly(
      [
        [-7, -44],
        [7, -44],
        [13, -24],
        [33, -9],
        [33, 2],
        [22, -1],
        [14, 6],
        [-14, 6],
        [-22, -1],
        [-33, 2],
        [-33, -9],
        [-13, -24],
      ],
      '#6d7f9e',
      '#283246'
    );

    fillMetalPoly(
      [
        [-6, -46],
        [6, -46],
        [11, -24],
        [11, 4],
        [-11, 4],
        [-11, -24],
      ],
      '#899cb9',
      '#3b4760'
    );

    for (const rx of [-24, -18, 18, 24]) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + rx - 1.5, y - 16, 3, 10);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(x + rx - 1.5, y - 19, 3, 3);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(x + rx - 1, y - 6, 2, 2);
    }

    drawCoreCockpitAndBadge(ctx, x, y - 13, y - 29, 1.05);
  } else {
    drawThrusterFlame(ctx, x - 11, y + 5, 9, 22, time, 0.1);
    drawThrusterFlame(ctx, x + 11, y + 5, 9, 22, time, 1.4);
    drawThrusterFlame(ctx, x - 29, y + 2, 6, 14, time, 2.7);
    drawThrusterFlame(ctx, x + 29, y + 2, 6, 14, time, 3.8);

    const [droneL, droneR] = getDreadnoughtDronePositions(x, y, time);
    for (const [drone, anchorX] of [
      [droneL, x - 24],
      [droneR, x + 24],
    ] as const) {
      ctx.save();
      ctx.strokeStyle = '#53f8ff';
      ctx.shadowColor = '#00f6ff';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(anchorX, y - 20);
      const midX = (anchorX + drone.x) / 2 + Math.sin(time * 22) * 2;
      const midY = (y - 20 + drone.y) / 2;
      ctx.lineTo(midX, midY);
      ctx.lineTo(drone.x, drone.y + 4);
      ctx.stroke();

      const dx = Math.round(drone.x);
      const dy = Math.round(drone.y);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#8fa4c4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx - 8, dy - 7);
      ctx.lineTo(dx + 8, dy + 7);
      ctx.moveTo(dx + 8, dy - 7);
      ctx.lineTo(dx - 8, dy + 7);
      ctx.stroke();

      ctx.fillStyle = '#334057';
      ctx.strokeStyle = '#111622';
      ctx.lineWidth = 1.2;
      ctx.fillRect(dx - 6, dy - 6, 12, 12);
      ctx.strokeRect(dx - 6, dy - 6, 12, 12);

      ctx.fillStyle = '#e056ff';
      ctx.shadowColor = '#e056ff';
      ctx.shadowBlur = 8;
      ctx.fillRect(dx - 2.5, dy - 2.5, 5, 5);
      ctx.fillStyle = '#7bf9ff';
      ctx.fillRect(dx - 1, dy - 1, 2, 2);
      ctx.restore();
    }

    drawVerticalCannon(-16, -49, 25, 5.5, '#ff4fd8');
    drawVerticalCannon(16, -49, 25, 5.5, '#ff4fd8');
    drawVerticalCannon(-30, -34, 18, 4.5, '#ff4fd8');
    drawVerticalCannon(30, -34, 18, 4.5, '#ff4fd8');
    drawMuzzleFlare(ctx, x - 16, y - 50, muzzleFlash);
    drawMuzzleFlare(ctx, x + 16, y - 50, muzzleFlash);
    drawMuzzleFlare(ctx, x - 30, y - 35, muzzleFlash * 0.85);
    drawMuzzleFlare(ctx, x + 30, y - 35, muzzleFlash * 0.85);

    ctx.save();
    ctx.fillStyle = '#2d374c';
    ctx.strokeStyle = '#101624';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x - 6, y - 59, 12, 25);
    ctx.strokeRect(x - 6, y - 59, 12, 25);
    ctx.fillStyle = '#6df9ff';
    ctx.shadowColor = '#00f6ff';
    ctx.shadowBlur = 12;
    ctx.fillRect(x - 2.5, y - 58, 5, 22);
    ctx.fillStyle = '#e04cff';
    ctx.fillRect(x - 6, y - 55, 2, 16);
    ctx.fillRect(x + 4, y - 55, 2, 16);
    ctx.restore();
    drawMuzzleFlare(ctx, x, y - 60, muzzleFlash * 1.35);

    fillMetalPoly(
      [
        [-15, -4],
        [-28, 7],
        [-23, 9],
        [-10, 4],
        [10, 4],
        [23, 9],
        [28, 7],
        [15, -4],
      ],
      '#5c6d8a',
      '#232c3d'
    );

    fillMetalPoly(
      [
        [-8, -42],
        [8, -42],
        [15, -24],
        [38, -9],
        [38, 3],
        [26, 0],
        [16, 7],
        [-16, 7],
        [-26, 0],
        [-38, 3],
        [-38, -9],
        [-15, -24],
      ],
      '#6d80a0',
      '#273145'
    );

    ctx.save();
    ctx.strokeStyle = '#38f6ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 5;
    ctx.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 16, y - 14);
      ctx.lineTo(x + side * 25, y - 10);
      ctx.lineTo(x + side * 32, y - 10);
      ctx.moveTo(x + side * 18, y - 9);
      ctx.lineTo(x + side * 27, y - 5);
      ctx.lineTo(x + side * 34, y - 5);
      ctx.stroke();
    }
    ctx.restore();

    fillMetalPoly(
      [
        [-8, -40],
        [8, -40],
        [12, -20],
        [12, 5],
        [-12, 5],
        [-12, -20],
      ],
      '#8b9ebd',
      '#3a4760'
    );

    drawCoreCockpitAndBadge(ctx, x, y - 12, y - 28, 1.08);
  }

  if (tier >= 3) {
    const shieldRadius = tier === 5 ? 43 : tier === 4 ? 39 : 35;
    const shieldCy = y - 22;
    if (shieldReady) {
      const pulse = 0.45 + 0.2 * Math.sin(time * 5.2);
      ctx.save();
      ctx.strokeStyle = `rgba(60, 248, 255, ${pulse.toFixed(2)})`;
      ctx.fillStyle = 'rgba(0, 236, 255, 0.06)';
      ctx.shadowColor = '#00f6ff';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, shieldCy, shieldRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(200, 255, 255, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, shieldCy, shieldRadius - 1, -Math.PI * 0.78, -Math.PI * 0.22);
      ctx.stroke();
      ctx.restore();
    } else if (shieldCharge > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 236, 255, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(
        x,
        shieldCy,
        shieldRadius,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, shieldCharge)
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawUpgradeCapsule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  time: number
): void {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const pulse = 0.75 + 0.25 * Math.sin(time * 10);

  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x + width, y + height);
  grad.addColorStop(0, '#00f6ff');
  grad.addColorStop(1, '#ff38b8');

  ctx.fillStyle = 'rgba(7, 14, 30, 0.92)';
  ctx.strokeStyle = grad;
  ctx.shadowColor = Math.sin(time * 8) > 0 ? '#00f6ff' : '#ff38b8';
  ctx.shadowBlur = 12 * pulse;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#9cfbff';
  ctx.font = '700 8px "Silkscreen", "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowBlur = 6;
  ctx.fillText('UPG', cx, cy + 0.5);
  ctx.restore();
}

export function drawPlayerPlasmaBolt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isMega = false
): void {
  ctx.save();
  const cx = x + width / 2;

  const tailGrad = ctx.createLinearGradient(cx, y, cx, y + height);
  if (isMega) {
    tailGrad.addColorStop(0, '#ffffff');
    tailGrad.addColorStop(0.45, '#5ef8ff');
    tailGrad.addColorStop(1, 'rgba(0, 210, 255, 0.14)');
    ctx.shadowColor = '#00f6ff';
    ctx.shadowBlur = 16;
  } else {
    tailGrad.addColorStop(0, '#ffffff');
    tailGrad.addColorStop(0.35, '#6df9ff');
    tailGrad.addColorStop(1, 'rgba(0, 215, 255, 0.08)');
    ctx.shadowColor = '#00f6ff';
    ctx.shadowBlur = 11;
  }

  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(cx, y - 2);
  ctx.lineTo(x + width, y + height * 0.34);
  ctx.lineTo(cx + width * 0.28, y + height);
  ctx.lineTo(cx - width * 0.28, y + height);
  ctx.lineTo(x, y + height * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - Math.max(1, width * 0.22), y + 1, Math.max(2, width * 0.44), height * 0.56);
  ctx.restore();
}

/**
 * Renders 6 completely distinct neon enemy projectiles — one unique signature weapon per alien class!
 */
export function drawEnemyProjectile(
  ctx: CanvasRenderingContext2D,
  kind: EnemyProjectileKind,
  x: number,
  y: number,
  width: number,
  height: number,
  vx: number,
  vy: number,
  animFrame: number,
  time: number
): void {
  const cx = x + width / 2;
  const cy = y + height / 2;

  ctx.save();

  if (kind === 'ORANGE_ORB') {
    // 10-pt Vanguard: Fiery amber-orange plasma fireball with trailing flame plume
    const tailGrad = ctx.createLinearGradient(cx, y - 4, cx, y + height);
    tailGrad.addColorStop(0, 'rgba(255, 93, 56, 0)');
    tailGrad.addColorStop(0.55, '#ff6d2e');
    tailGrad.addColorStop(1, '#ffd46e');
    ctx.fillStyle = tailGrad;
    ctx.shadowColor = '#ff6d2e';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(cx, y - 3);
    ctx.lineTo(cx + 5.5, cy + 2);
    ctx.arc(cx, cy + 3, 5.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // Hot white-gold core
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(cx, cy + 3, 2.7 + Math.sin(time * 24) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'PURPLE_SHURIKEN') {
    // 15-pt Void Drone: Spinning 4-pointed neon violet energy cross/shuriken
    ctx.translate(cx, cy);
    ctx.rotate(time * 12);
    ctx.fillStyle = '#c87cff';
    ctx.strokeStyle = '#7c3aed';
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 7.5 : 2.4;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'GREEN_HELIX') {
    // 20-pt Neon Raider: Twin-strand neon emerald-green acid energy helix
    ctx.lineCap = 'round';
    ctx.shadowColor = '#00e8a5';
    ctx.shadowBlur = 11;

    for (const phaseOff of [0, Math.PI]) {
      ctx.strokeStyle = phaseOff === 0 ? '#8dff72' : '#00dfa2';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const px = cx + Math.sin(t * Math.PI * 2 + time * 16 + phaseOff) * 4.5;
        const py = y + t * height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Glowing droplet tip
    ctx.fillStyle = '#e8ffea';
    ctx.beginPath();
    ctx.arc(cx, y + height, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'CRIMSON_DART') {
    // 50-pt Forked Sniper: Razor-sharp angled crimson diamond laser needle
    const angle = Math.atan2(vy, vx) - Math.PI / 2;
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = '#ff1268';
    ctx.shadowBlur = 14;

    ctx.fillStyle = '#ff2474';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.52);
    ctx.lineTo(4.2, 0);
    ctx.lineTo(0, -height * 0.52);
    ctx.lineTo(-4.2, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff0f6';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.36);
    ctx.lineTo(1.7, 0);
    ctx.lineTo(0, -height * 0.32);
    ctx.lineTo(-1.7, 0);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'ELITE_DISRUPTOR') {
    // 60-pt Armored Elite: Heavy pulsing gold/cyan cybernetic disruptor ring orb
    const pulse = 1 + Math.sin(time * 20) * 0.12;
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    ctx.strokeStyle = '#00f6ff';
    ctx.shadowColor = '#00f6ff';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating golden cross arcs inside ring
    ctx.rotate(time * 9);
    ctx.strokeStyle = '#fff08a';
    ctx.shadowColor = '#ffd46e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 30-pt Top Pink Squadron: Iconic jagged hot-pink lightning bolt (Reference Image 1!)
    const dir = animFrame === 0 ? 1 : -1;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'round';

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx + 4.5 * dir, y + height * 0.22);
      ctx.lineTo(cx - 4.5 * dir, y + height * 0.48);
      ctx.lineTo(cx + 4 * dir, y + height * 0.74);
      ctx.lineTo(cx, y + height);
    };

    ctx.strokeStyle = '#ff38b8';
    ctx.shadowColor = '#ff26a8';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4.2;
    tracePath();
    ctx.stroke();

    ctx.strokeStyle = '#fff2fc';
    ctx.shadowBlur = 5;
    ctx.lineWidth = 1.8;
    tracePath();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ff38b8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx, y + height, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawHomingRocket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number
): void {
  const angle = Math.atan2(vy, vx) + Math.PI / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = '#ff9233';
  ctx.shadowColor = '#ff5500';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(-2, 5);
  ctx.lineTo(2, 5);
  ctx.lineTo(0, 12);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(-2, -4, 4, 9);

  ctx.fillStyle = '#ff3b5c';
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.lineTo(2, -4);
  ctx.lineTo(0, -8);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
