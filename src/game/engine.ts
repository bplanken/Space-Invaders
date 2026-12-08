import { CyberpunkBackdrop } from './backdrop';
import { SoundEngine } from './soundEngine';
import {
  ALIEN_ARCHETYPES,
  COLORS,
  INVADER_EXPLOSION_SPRITE,
  INVADER_SPRITES,
  MINI_LIFE_SHIP_SPRITE,
  PLAYER_EXPLOSION_FRAMES,
  drawCyberShip,
  drawCyberUfo,
  drawEnemyProjectile,
  drawGradientSprite,
  drawHomingRocket,
  drawPlayerPlasmaBolt,
  drawSprite,
  drawUpgradeCapsule,
  getDreadnoughtDronePositions,
} from './sprites';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  EnemyProjectileKind,
  ExplosionFlash,
  FloatingText,
  GROUND_Y,
  GamePhase,
  HIGH_SCORE_STORAGE_KEY,
  HomingRocket,
  HudSnapshot,
  InputState,
  Invader,
  InvaderSpriteKind,
  PLAYER_BASE_Y,
  Particle,
  Player,
  Projectile,
  SHIELD_RECHARGE_SECONDS,
  SHIP_TIERS,
  ShipTier,
  ShockwaveRing,
  UFO_Y,
  UPGRADE_DROP_CHANCE,
  Ufo,
  UpgradeCapsule,
} from './types';

const UFO_SCORE_TABLE = [100, 150, 300, 100, 200, 150, 300, 100, 250, 200];
const INVADER_PIXEL_SCALE = 3;
const EXTRA_LIFE_SCORE = 2500;

interface WaveBlueprint {
  title: string;
  pattern: readonly string[];
}

const CHAR_TO_KIND: Record<string, InvaderSpriteKind> = {
  P: 'TOP_PINK',
  G: 'MID_GREEN',
  V: 'LOWER_PURPLE',
  O: 'BOTTOM_ORANGE',
  E: 'ELITE_ARMORED',
  S: 'SNIPER_CRIMSON',
};

interface EnemyProjectileSpec {
  kind: EnemyProjectileKind;
  width: number;
  height: number;
  speedBonus: number;
  primaryColor: string;
  secondaryColor: string;
}

const ALIEN_PROJECTILE_SPECS: Record<InvaderSpriteKind, EnemyProjectileSpec> = {
  BOTTOM_ORANGE: {
    kind: 'ORANGE_ORB',
    width: 12,
    height: 16,
    speedBonus: 0,
    primaryColor: '#ff6d2e',
    secondaryColor: '#ffd46e',
  },
  LOWER_PURPLE: {
    kind: 'PURPLE_SHURIKEN',
    width: 14,
    height: 14,
    speedBonus: 14,
    primaryColor: '#b36bff',
    secondaryColor: '#f3e8ff',
  },
  MID_GREEN: {
    kind: 'GREEN_HELIX',
    width: 12,
    height: 26,
    speedBonus: 8,
    primaryColor: '#3bff9c',
    secondaryColor: '#e2ffea',
  },
  TOP_PINK: {
    kind: 'PINK_LIGHTNING',
    width: 10,
    height: 32,
    speedBonus: 18,
    primaryColor: '#ff38b8',
    secondaryColor: '#fff0fa',
  },
  SNIPER_CRIMSON: {
    kind: 'CRIMSON_DART',
    width: 10,
    height: 24,
    speedBonus: 42,
    primaryColor: '#ff2474',
    secondaryColor: '#fff0f6',
  },
  ELITE_ARMORED: {
    kind: 'ELITE_DISRUPTOR',
    width: 16,
    height: 16,
    speedBonus: 32,
    primaryColor: '#00f6ff',
    secondaryColor: '#fff08a',
  },
};

const PROJECTILE_BURST_COLORS: Record<EnemyProjectileKind, { primary: string; secondary: string }> = {
  ORANGE_ORB: { primary: '#ff6d2e', secondary: '#ffd46e' },
  PURPLE_SHURIKEN: { primary: '#b36bff', secondary: '#f3e8ff' },
  GREEN_HELIX: { primary: '#3bff9c', secondary: '#e2ffea' },
  PINK_LIGHTNING: { primary: '#ff38b8', secondary: '#fff0fa' },
  CRIMSON_DART: { primary: '#ff2474', secondary: '#fff0f6' },
  ELITE_DISRUPTOR: { primary: '#00f6ff', secondary: '#fff08a' },
};

// Distinct alien combinations & tactical formations per level (Wave 1 matches Reference Image 1!)
const WAVE_BLUEPRINTS: readonly WaveBlueprint[] = [
  {
    title: 'NEON INCURSION',
    pattern: [
      'PPPPPPPPPPP',
      'PPPPPPPPPPP',
      'GGGGGGGGGGG',
      'VVVVVVVVVVV',
      'OOOOOOOOOOO',
    ],
  },
  {
    title: 'ARMORED VANGUARD',
    pattern: [
      '.E.EE.EE.E.',
      'PPPPPPPPPPP',
      'GG.GGGGG.GG',
      'VVVVVVVVVVV',
      'OO.OOOOO.OO',
    ],
  },
  {
    title: 'PHANTOM PINCER',
    pattern: [
      'EEEP...PEEE',
      'PPPS...SPPP',
      'GGGG...GGGG',
      'VVVV...VVVV',
      'OOOO...OOOO',
    ],
  },
  {
    title: 'CYBER CHEVRON',
    pattern: [
      'SPPPPPPPPPS',
      '.GGGGGGGGG.',
      '..VVEEEVV..',
      '...OOEOO...',
      '....EEE....',
    ],
  },
  {
    title: 'CHECKERED BLITZ',
    pattern: [
      'E.S.E.E.S.E',
      'PPPPPPPPPPP',
      'G.E.GGG.E.G',
      'V.VV.S.VV.V',
      'OOOOOOOOOOO',
    ],
  },
  {
    title: 'DREAD ARMADA',
    pattern: [
      'EEEEEEEEEEE',
      'SPPPPPPPPPS',
      'GG.EEEEE.GG',
      'VV.S.S.S.VV',
      'OOOOOOOOOOO',
    ],
  },
];

function getWaveBlueprint(waveNumber: number): WaveBlueprint {
  if (waveNumber <= WAVE_BLUEPRINTS.length) {
    return WAVE_BLUEPRINTS[waveNumber - 1];
  }
  const cycleIdx = ((waveNumber - 2) % (WAVE_BLUEPRINTS.length - 1)) + 1;
  const base = WAVE_BLUEPRINTS[cycleIdx];
  return {
    title: `${base.title} MK-${Math.floor((waveNumber - 1) / WAVE_BLUEPRINTS.length) + 1}`,
    pattern: base.pattern,
  };
}

function formatArcadeNumber(n: number): string {
  const clamped = Math.max(0, Math.min(999999, Math.floor(n)));
  const padded = String(clamped).padStart(6, '0');
  return `${padded.slice(0, 3)},${padded.slice(3)}`;
}

export class SpaceInvadersEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sound: SoundEngine;
  private backdrop: CyberpunkBackdrop;
  private onHudChange: (hud: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  private phase: GamePhase = 'TITLE';
  private score = 0;
  private highScore = 0;
  private isNewHighScore = false;
  private wave = 1;
  private waveTitle = WAVE_BLUEPRINTS[0].title;
  private waveInitialCount = 55;
  private wavesCleared = 0;
  private lives = 3;
  private extraLifeAwarded = false;
  private shotsFired = 0;

  private input: InputState = { left: false, right: false, fire: false };
  private fireCooldown = 0;

  private player: Player;
  private invaders: Invader[] = [];
  private projectiles: Projectile[] = [];
  private rockets: HomingRocket[] = [];
  private capsules: UpgradeCapsule[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private explosionFlashes: ExplosionFlash[] = [];
  private shockwaves: ShockwaveRing[] = [];

  private ufo: Ufo = {
    active: false,
    x: 0,
    y: UFO_Y,
    width: 76,
    height: 30,
    vx: 150,
    points: 100,
    trailTimer: 0,
  };
  private ufoSpawnTimer = 14;

  // Invader formation march state
  private marchDir: 1 | -1 = 1;
  private marchTimer = 0;
  private marchStepCount = 0;
  private invaderAnimFrame: 0 | 1 = 0;
  private enemyFireTimer = 0.85;

  // Transitions & juice
  private waveClearTimer = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeDuration = 0.25;
  private shakeIntensity = 0;

  constructor(
    canvas: HTMLCanvasElement,
    sound: SoundEngine,
    onHudChange: (hud: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to initialize 2D canvas context.');
    }
    this.ctx = context;
    this.sound = sound;
    this.backdrop = new CyberpunkBackdrop();
    this.onHudChange = onHudChange;

    this.highScore = this.loadHighScore();
    this.player = this.createPlayer(1);
    this.spawnWave(1);
    this.configureCanvasResolution();
    this.emitHud();
  }

  private loadHighScore(): number {
    try {
      const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(val: number): void {
    try {
      window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(val));
    } catch {
      // Ignore storage failures
    }
  }

  public configureCanvasResolution(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = CANVAS_WIDTH * dpr;
    this.canvas.height = CANVAS_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.sound.setMusicMode('STOPPED');
    this.sound.setUfoHumActive(false);
    this.sound.stopGameOver();
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public setInput(partial: Partial<InputState>): void {
    if (partial.left !== undefined) this.input.left = partial.left;
    if (partial.right !== undefined) this.input.right = partial.right;
    if (partial.fire !== undefined) this.input.fire = partial.fire;
  }

  public clearInputs(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.fire = false;
  }

  public startNewGame(): void {
    this.sound.unlock();
    this.sound.stopGameOver();
    this.score = 0;
    this.isNewHighScore = false;
    this.wave = 1;
    this.wavesCleared = 0;
    this.lives = 3;
    this.extraLifeAwarded = false;
    this.shotsFired = 0;
    this.fireCooldown = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;

    this.player = this.createPlayer(1);
    this.projectiles = [];
    this.rockets = [];
    this.capsules = [];
    this.particles = [];
    this.floatingTexts = [];
    this.explosionFlashes = [];
    this.shockwaves = [];

    this.resetUfo();
    this.spawnWave(1);

    this.phase = 'PLAYING';
    // All waves use dedicated custom MP3 soundtracks (odd waves: Hard Reset, even waves: Iron Vein)
    this.sound.setMusicMode('STOPPED');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.sound.setUfoHumActive(false);
      this.clearInputs();
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.sound.unlock();
      this.phase = 'PLAYING';
      if (this.ufo.active) {
        this.sound.setUfoHumActive(true);
      }
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public pauseIfPlaying(): void {
    if (this.phase === 'PLAYING') {
      this.togglePause();
    }
  }

  private emitHud(): void {
    const shieldCharge =
      this.player.tier >= 3
        ? this.player.shieldReady
          ? 1
          : Math.max(0, 1 - this.player.shieldRechargeTimer / SHIELD_RECHARGE_SECONDS)
        : 0;

    this.onHudChange({
      phase: this.phase,
      score: this.score,
      highScore: this.highScore,
      wave: this.wave,
      waveTitle: this.waveTitle,
      nextWaveTitle: getWaveBlueprint(this.wave + 1).title,
      lives: this.lives,
      shipTier: this.player.tier,
      shieldReady: this.player.tier >= 3 && this.player.shieldReady,
      shieldCharge,
      isNewHighScore: this.isNewHighScore,
      wavesCleared: this.wavesCleared,
    });
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewHighScore = true;
      this.saveHighScore(this.highScore);
    }

    if (!this.extraLifeAwarded && this.score >= EXTRA_LIFE_SCORE) {
      this.extraLifeAwarded = true;
      this.lives = Math.min(this.lives + 1, 5);
      this.sound.playExtraLife();
      this.floatingTexts.push({
        x: this.player.x + this.player.width / 2,
        y: this.player.y - 24,
        text: '1UP!',
        color: COLORS.greenLife,
        life: 1.4,
        maxLife: 1.4,
      });
    }

    this.emitHud();
  }

  private createPlayer(tier: ShipTier): Player {
    const info = SHIP_TIERS[tier];
    return {
      x: Math.round((CANVAS_WIDTH - info.width) / 2),
      y: PLAYER_BASE_Y - info.height,
      width: info.width,
      height: info.height,
      speed: 355,
      tier,
      alive: true,
      respawnTimer: 0,
      invulnerableTimer: 0,
      muzzleFlashTimer: 0,
      shieldReady: tier >= 3,
      shieldRechargeTimer: 0,
      rocketTimer: 1.4,
      droneFireTimer: 0.45,
      explosionFrame: 0,
      explosionAnimTimer: 0,
    };
  }

  private setPlayerTier(nextTier: ShipTier): void {
    const prevCenterX = this.player.x + this.player.width / 2;
    const prevTier = this.player.tier;
    const info = SHIP_TIERS[nextTier];

    this.player.tier = nextTier;
    this.player.width = info.width;
    this.player.height = info.height;
    this.player.y = PLAYER_BASE_Y - info.height;
    this.player.x = Math.max(
      28,
      Math.min(CANVAS_WIDTH - 28 - info.width, Math.round(prevCenterX - info.width / 2))
    );

    if (nextTier >= 3 && prevTier < 3) {
      this.player.shieldReady = true;
      this.player.shieldRechargeTimer = 0;
    } else if (nextTier < 3) {
      this.player.shieldReady = false;
      this.player.shieldRechargeTimer = 0;
    }

    this.emitHud();
  }

  private spawnWave(waveNumber: number): void {
    const blueprint = getWaveBlueprint(waveNumber);
    this.waveTitle = blueprint.title;
    this.backdrop.setStormIntensity(waveNumber);

    this.invaders = [];
    const cols = 11;
    const colSpacing = 50;
    const rowSpacing = 41;
    const formationWidth = (cols - 1) * colSpacing + 12 * INVADER_PIXEL_SCALE;
    const startX = Math.round((CANVAS_WIDTH - formationWidth) / 2);
    // Each wave starts slightly lower (capped safely for fairness)
    const startY = 148 + Math.min(waveNumber - 1, 5) * 14;

    // On wave 7+, progressively promote extra standard aliens into Armored Elites & Snipers
    const elitePromotionRate = waveNumber > 6 ? Math.min(0.45, (waveNumber - 6) * 0.1) : 0;

    let id = 1;
    for (let r = 0; r < blueprint.pattern.length; r++) {
      const rowStr = blueprint.pattern[r];
      for (let c = 0; c < Math.min(cols, rowStr.length); c++) {
        const ch = rowStr[c];
        if (ch === '.' || !CHAR_TO_KIND[ch]) continue;

        let kind = CHAR_TO_KIND[ch];
        if (
          elitePromotionRate > 0 &&
          kind !== 'ELITE_ARMORED' &&
          kind !== 'SNIPER_CRIMSON' &&
          ((r * 7 + c * 13 + waveNumber * 5) % 100) / 100 < elitePromotionRate
        ) {
          kind = (r + c) % 2 === 0 ? 'ELITE_ARMORED' : 'SNIPER_CRIMSON';
        }

        const archetype = ALIEN_ARCHETYPES[kind];
        const sprite = INVADER_SPRITES[kind][0];
        const width = sprite[0].length * INVADER_PIXEL_SCALE;
        const height = sprite.length * INVADER_PIXEL_SCALE;
        const colOffset = Math.round((12 * INVADER_PIXEL_SCALE - width) / 2);

        this.invaders.push({
          id: id++,
          row: r,
          col: c,
          points: archetype.points,
          hp: archetype.hp,
          maxHp: archetype.hp,
          hitFlashTimer: 0,
          topColor: archetype.topColor,
          bottomColor: archetype.bottomColor,
          glowColor: archetype.glowColor,
          spriteKind: kind,
          x: startX + c * colSpacing + colOffset,
          y: startY + r * rowSpacing,
          width,
          height,
          alive: true,
        });
      }
    }

    this.waveInitialCount = Math.max(1, this.invaders.length);
    this.marchDir = 1;
    this.marchTimer = Math.max(0.24, 0.45 - (waveNumber - 1) * 0.03);
    this.marchStepCount = 0;
    this.invaderAnimFrame = 0;
    this.enemyFireTimer = Math.max(0.35, 0.92 - (waveNumber - 1) * 0.08);
  }

  private resetUfo(): void {
    this.ufo.active = false;
    this.sound.setUfoHumActive(false);
    this.ufoSpawnTimer = Math.max(10, 15 - this.wave * 0.6) + Math.random() * 7;
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speedMin: number,
    speedMax: number,
    size = 3,
    spark = false,
    streak = false
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = 0.22 + Math.random() * 0.38;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: size + (Math.random() > 0.65 ? 1.5 : 0),
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        spark,
        streak,
      });
    }
  }

  /**
   * Color-matched neon star-burst spark explosion tailored to each alien's signature projectile.
   */
  private spawnEnemyImpactBurst(
    x: number,
    y: number,
    kind: EnemyProjectileKind = 'PINK_LIGHTNING'
  ): void {
    const palette = PROJECTILE_BURST_COLORS[kind];
    this.spawnParticles(x, y, palette.primary, 14, 70, 230, 2.5, true, true);
    this.spawnParticles(x, y, palette.secondary, 10, 45, 165, 2.2, true, true);
    this.shockwaves.push({
      x,
      y,
      radius: 4,
      maxRadius: kind === 'ELITE_DISRUPTOR' ? 34 : 28,
      color: palette.primary,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  private update(dt: number): void {
    if (this.phase !== 'PAUSED') {
      this.elapsedTime += dt;
      this.backdrop.update(dt);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
      }
    }

    if (this.phase === 'PLAYING' || this.phase === 'WAVE_CLEAR' || this.phase === 'GAME_OVER') {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      this.updateExplosionFlashes(dt);
      this.updateShockwaves(dt);
    }

    if (this.phase === 'WAVE_CLEAR') {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        this.wave += 1;
        this.projectiles = [];
        this.rockets = [];
        this.capsules = [];
        this.fireCooldown = 0;
        this.resetUfo();
        this.spawnWave(this.wave);
        this.player = this.createPlayer(1);
        this.player.invulnerableTimer = 1.25;
        this.phase = 'PLAYING';
        this.sound.setMusicMode('STOPPED');
        this.emitHud();
      }
      return;
    }

    if (this.phase !== 'PLAYING') {
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.updatePlayer(dt);
    this.updateUfo(dt);
    this.updateInvaders(dt);
    this.updateProjectiles(dt);
    this.updateRockets(dt);
    this.updateCapsules(dt);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.alpha = p.life / p.maxLife;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateExplosionFlashes(dt: number): void {
    for (let i = this.explosionFlashes.length - 1; i >= 0; i--) {
      const ef = this.explosionFlashes[i];
      ef.life -= dt;
      if (ef.life <= 0) {
        this.explosionFlashes.splice(i, 1);
      }
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = sw.maxRadius * progress;
    }
  }

  private updatePlayer(dt: number): void {
    if (!this.player.alive) {
      this.player.respawnTimer -= dt;
      this.player.explosionAnimTimer -= dt;
      if (this.player.explosionAnimTimer <= 0) {
        this.player.explosionFrame = this.player.explosionFrame === 0 ? 1 : 0;
        this.player.explosionAnimTimer = 0.09;
      }
      if (this.player.respawnTimer <= 0) {
        if (this.lives > 0) {
          this.player = this.createPlayer(1);
          this.player.invulnerableTimer = 2.2;
          this.projectiles = this.projectiles.filter((p) => p.fromPlayer || p.y < 380);
          this.emitHud();
        } else {
          this.triggerGameOver();
        }
      }
      return;
    }

    if (this.player.invulnerableTimer > 0) {
      this.player.invulnerableTimer = Math.max(0, this.player.invulnerableTimer - dt);
    }

    if (this.player.muzzleFlashTimer > 0) {
      this.player.muzzleFlashTimer = Math.max(0, this.player.muzzleFlashTimer - dt);
    }

    if (this.player.tier >= 3 && !this.player.shieldReady) {
      this.player.shieldRechargeTimer -= dt;
      if (this.player.shieldRechargeTimer <= 0) {
        this.player.shieldRechargeTimer = 0;
        this.player.shieldReady = true;
        this.sound.playShieldReady();
        const cx = this.player.x + this.player.width / 2;
        this.shockwaves.push({
          x: cx,
          y: PLAYER_BASE_Y - 22,
          radius: 10,
          maxRadius: 46,
          color: COLORS.cyan,
          life: 0.3,
          maxLife: 0.3,
        });
        this.emitHud();
      }
    }

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }

    let moveDir = 0;
    if (this.input.left) moveDir -= 1;
    if (this.input.right) moveDir += 1;

    if (moveDir !== 0) {
      this.player.x += moveDir * this.player.speed * dt;
      const minX = 28;
      const maxX = CANVAS_WIDTH - 28 - this.player.width;
      if (this.player.x < minX) this.player.x = minX;
      if (this.player.x > maxX) this.player.x = maxX;
    }

    if (this.input.fire && this.fireCooldown <= 0) {
      this.firePlayerWeapons();
    }

    if (this.player.tier === 4 && this.countAliveInvaders() > 0) {
      this.player.rocketTimer -= dt;
      if (this.player.rocketTimer <= 0) {
        this.launchHomingRockets();
        this.player.rocketTimer = 2.05;
      }
    }

    if (this.player.tier === 5 && this.countAliveInvaders() > 0) {
      this.player.droneFireTimer -= dt;
      if (
        this.player.droneFireTimer <= 0 &&
        (this.input.fire || this.player.droneFireTimer <= -0.45)
      ) {
        this.fireDreadnoughtDrones();
        this.player.droneFireTimer = 0.55;
      }
    }
  }

  private firePlayerWeapons(): void {
    const cx = this.player.x + this.player.width / 2;
    const tier = this.player.tier;
    const spawnBolt = (
      ox: number,
      oy: number,
      vx: number,
      vy: number,
      w = 4.5,
      h = 20,
      isMega = false,
      pierce = 1
    ) => {
      this.projectiles.push({
        x: cx + ox - w / 2,
        y: PLAYER_BASE_Y + oy,
        vx,
        vy,
        width: w,
        height: h,
        fromPlayer: true,
        isMega,
        pierceRemaining: pierce,
        hitInvaderIds: pierce > 1 ? new Set<number>() : undefined,
        animFrame: 0,
        animTimer: 0,
        active: true,
      });
    };

    if (tier === 1) {
      spawnBolt(0, -56, 0, -780, 4.5, 22);
      this.fireCooldown = 0.23;
      this.sound.playPlayerFire(1);
    } else if (tier === 2) {
      spawnBolt(-15, -56, 0, -800, 4.5, 22);
      spawnBolt(15, -56, 0, -800, 4.5, 22);
      this.fireCooldown = 0.24;
      this.sound.playPlayerFire(2);
    } else if (tier === 3) {
      spawnBolt(0, -60, 0, -820, 5.5, 24);
      spawnBolt(-17, -54, -72, -790, 4.5, 21);
      spawnBolt(17, -54, 72, -790, 4.5, 21);
      this.fireCooldown = 0.25;
      this.sound.playPlayerFire(3);
    } else if (tier === 4) {
      spawnBolt(-15, -58, 0, -820, 4.5, 22);
      spawnBolt(15, -58, 0, -820, 4.5, 22);
      spawnBolt(-25, -52, -30, -790, 4, 20);
      spawnBolt(25, -52, 30, -790, 4, 20);
      this.fireCooldown = 0.26;
      this.sound.playPlayerFire(4);
    } else {
      spawnBolt(0, -72, 0, -880, 11, 36, true, 3);
      spawnBolt(-16, -58, 0, -820, 4.5, 22);
      spawnBolt(16, -58, 0, -820, 4.5, 22);
      spawnBolt(-30, -44, -46, -780, 4, 20);
      spawnBolt(30, -44, 46, -780, 4, 20);
      this.fireCooldown = 0.28;
      this.sound.playPlayerFire(5);
    }

    this.shotsFired += 1;
    this.player.muzzleFlashTimer = 0.11;
  }

  private launchHomingRockets(): void {
    const cx = this.player.x + this.player.width / 2;
    this.rockets.push(
      {
        x: cx - 22,
        y: PLAYER_BASE_Y - 22,
        vx: -95,
        vy: -220,
        life: 3.2,
        active: true,
        trailTimer: 0,
      },
      {
        x: cx + 22,
        y: PLAYER_BASE_Y - 22,
        vx: 95,
        vy: -220,
        life: 3.2,
        active: true,
        trailTimer: 0,
      }
    );
    this.sound.playRocketLaunch();
  }

  private fireDreadnoughtDrones(): void {
    const cx = this.player.x + this.player.width / 2;
    const drones = getDreadnoughtDronePositions(cx, PLAYER_BASE_Y, this.elapsedTime);
    this.sound.playDroneChirp();

    for (const drone of drones) {
      let targetX = drone.x;
      let targetY = drone.y - 300;
      let bestDist = Infinity;
      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        const ix = inv.x + inv.width / 2;
        const iy = inv.y + inv.height / 2;
        const d = Math.hypot(ix - drone.x, iy - drone.y);
        if (d < bestDist) {
          bestDist = d;
          targetX = ix;
          targetY = iy;
        }
      }

      const dx = targetX - drone.x;
      const dy = targetY - drone.y;
      const len = Math.hypot(dx, dy) || 1;
      const speed = 740;
      const vx = Math.max(-210, Math.min(210, (dx / len) * speed));
      const vy = -Math.sqrt(Math.max(10000, speed * speed - vx * vx));

      this.projectiles.push({
        x: drone.x - 2,
        y: drone.y - 10,
        vx,
        vy,
        width: 4,
        height: 16,
        fromPlayer: true,
        isDrone: true,
        pierceRemaining: 1,
        animFrame: 0,
        animTimer: 0,
        active: true,
      });
    }
  }

  private updateRockets(dt: number): void {
    for (const r of this.rockets) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0 || r.y < 36 || r.x < -20 || r.x > CANVAS_WIDTH + 20) {
        r.active = false;
        continue;
      }

      let tx: number | null = null;
      let ty: number | null = null;
      let bestDist = Infinity;

      if (this.ufo.active) {
        const ux = this.ufo.x + this.ufo.width / 2;
        const uy = this.ufo.y + this.ufo.height / 2;
        bestDist = Math.hypot(ux - r.x, uy - r.y);
        tx = ux;
        ty = uy;
      }

      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        const ix = inv.x + inv.width / 2;
        const iy = inv.y + inv.height / 2;
        const d = Math.hypot(ix - r.x, iy - r.y);
        if (d < bestDist) {
          bestDist = d;
          tx = ix;
          ty = iy;
        }
      }

      if (tx !== null && ty !== null) {
        const desiredX = tx - r.x;
        const desiredY = ty - r.y;
        const dist = Math.hypot(desiredX, desiredY) || 1;
        const desiredSpeed = 470;
        const steer = 7.5 * dt;
        r.vx += ((desiredX / dist) * desiredSpeed - r.vx) * steer;
        r.vy += ((desiredY / dist) * desiredSpeed - r.vy) * steer;
      }

      const speed = Math.hypot(r.vx, r.vy) || 1;
      const targetSpeed = 480;
      r.vx = (r.vx / speed) * targetSpeed;
      r.vy = (r.vy / speed) * targetSpeed;

      r.x += r.vx * dt;
      r.y += r.vy * dt;

      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        r.trailTimer = 0.025;
        this.particles.push({
          x: r.x,
          y: r.y + 4,
          vx: (Math.random() - 0.5) * 30,
          vy: 35 + Math.random() * 35,
          size: 2.5,
          color: Math.random() > 0.35 ? '#ff9933' : '#6df9ff',
          alpha: 0.9,
          life: 0.22,
          maxLife: 0.22,
        });
      }

      if (
        this.ufo.active &&
        this.rectsOverlap(
          r.x - 5,
          r.y - 6,
          10,
          12,
          this.ufo.x,
          this.ufo.y,
          this.ufo.width,
          this.ufo.height
        )
      ) {
        r.active = false;
        this.destroyUfo();
        continue;
      }

      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        if (this.rectsOverlap(r.x - 5, r.y - 6, 10, 12, inv.x, inv.y, inv.width, inv.height)) {
          r.active = false;
          this.damageInvader(inv, 1);
          this.spawnParticles(r.x, r.y, '#ff9933', 12, 45, 165, 3);
          this.shockwaves.push({
            x: r.x,
            y: r.y,
            radius: 3,
            maxRadius: 24,
            color: '#ffb347',
            life: 0.2,
            maxLife: 0.2,
          });
          break;
        }
      }
    }

    this.rockets = this.rockets.filter((r) => r.active);
  }

  private updateCapsules(dt: number): void {
    for (const cap of this.capsules) {
      if (!cap.active) continue;
      cap.phase += dt * 4.2;
      cap.y += cap.vy * dt;
      cap.x += Math.sin(cap.phase) * 28 * dt;
      cap.x = Math.max(30, Math.min(CANVAS_WIDTH - 30 - cap.width, cap.x));

      if (cap.y > GROUND_Y - 6) {
        cap.active = false;
        continue;
      }

      if (
        this.player.alive &&
        this.rectsOverlap(
          cap.x,
          cap.y,
          cap.width,
          cap.height,
          this.player.x - 6,
          this.player.y - 6,
          this.player.width + 12,
          this.player.height + 10
        )
      ) {
        cap.active = false;
        this.collectUpgradeCapsule();
      }
    }

    this.capsules = this.capsules.filter((c) => c.active);
  }

  private collectUpgradeCapsule(): void {
    const cx = this.player.x + this.player.width / 2;
    const cy = PLAYER_BASE_Y - 24;

    const isMaxBonus = this.player.tier >= 5;
    this.sound.playUpgrade(isMaxBonus);
    this.spawnParticles(cx, cy, COLORS.cyan, 18, 60, 210, 3);
    this.spawnParticles(cx, cy, COLORS.magenta, 12, 50, 175, 2.5);
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 6,
      maxRadius: 56,
      color: COLORS.cyan,
      life: 0.34,
      maxLife: 0.34,
    });

    if (this.player.tier < 5) {
      const nextTier = (this.player.tier + 1) as ShipTier;
      this.setPlayerTier(nextTier);
      this.floatingTexts.push({
        x: cx,
        y: cy - 26,
        text: `TYPE ${nextTier}: ${SHIP_TIERS[nextTier].name}!`,
        color: '#6df9ff',
        life: 1.5,
        maxLife: 1.5,
      });
    } else {
      this.player.shieldReady = true;
      this.player.shieldRechargeTimer = 0;
      this.addScore(500);
      this.floatingTexts.push({
        x: cx,
        y: cy - 26,
        text: '+500 MAX POWER!',
        color: '#ffd26a',
        life: 1.35,
        maxLife: 1.35,
      });
    }
  }

  private updateUfo(dt: number): void {
    const aliveCount = this.countAliveInvaders();

    if (this.ufo.active) {
      this.ufo.x += this.ufo.vx * dt;

      // Glowing multi-color pixel thruster trail streaming behind UFO
      this.ufo.trailTimer -= dt;
      if (this.ufo.trailTimer <= 0) {
        this.ufo.trailTimer = 0.02;
        const backX = this.ufo.vx > 0 ? this.ufo.x + 2 : this.ufo.x + this.ufo.width - 2;
        const cy = this.ufo.y + this.ufo.height * 0.52;
        const palette = ['#ff4fd8', '#00f6ff', '#ffd26a', '#ffffff'];
        for (let i = 0; i < 2; i++) {
          this.particles.push({
            x: backX + (Math.random() - 0.5) * 6,
            y: cy + (Math.random() - 0.5) * 8,
            vx: -Math.sign(this.ufo.vx) * (70 + Math.random() * 100),
            vy: (Math.random() - 0.5) * 26,
            size: 2 + Math.random() * 2.5,
            color: palette[Math.floor(Math.random() * palette.length)],
            alpha: 0.95,
            life: 0.28 + Math.random() * 0.26,
            maxLife: 0.54,
          });
        }
      }

      if (
        (this.ufo.vx > 0 && this.ufo.x > CANVAS_WIDTH + 24) ||
        (this.ufo.vx < 0 && this.ufo.x + this.ufo.width < -24)
      ) {
        this.resetUfo();
      }
      return;
    }

    if (aliveCount < 5 || !this.player.alive) return;

    this.ufoSpawnTimer -= dt;
    if (this.ufoSpawnTimer <= 0) {
      const fromLeft = Math.random() < 0.5;
      const speed = 150 + Math.min(this.wave - 1, 8) * 10;
      this.ufo.active = true;
      this.ufo.x = fromLeft ? -this.ufo.width - 10 : CANVAS_WIDTH + 10;
      this.ufo.y = UFO_Y;
      this.ufo.vx = fromLeft ? speed : -speed;
      this.ufo.points = UFO_SCORE_TABLE[this.shotsFired % UFO_SCORE_TABLE.length];
      this.sound.setUfoHumActive(true);
    }
  }

  private destroyUfo(): void {
    const ufoCenterX = this.ufo.x + this.ufo.width / 2;
    const ufoCenterY = this.ufo.y + this.ufo.height / 2;
    const bonus = this.ufo.points;
    this.resetUfo();
    this.sound.playUfoExplosion();
    this.addScore(bonus);
    this.hitStopTimer = 0.055;
    this.triggerShake(4.8, 0.24);
    this.spawnParticles(ufoCenterX, ufoCenterY, '#ff4fd8', 22, 65, 225, 3, true, true);
    this.spawnParticles(ufoCenterX, ufoCenterY, '#00f6ff', 16, 55, 195, 2.5);
    this.shockwaves.push({
      x: ufoCenterX,
      y: ufoCenterY,
      radius: 5,
      maxRadius: 48,
      color: '#ff4fd8',
      life: 0.3,
      maxLife: 0.3,
    });
    this.floatingTexts.push({
      x: ufoCenterX,
      y: ufoCenterY,
      text: `+${bonus}`,
      color: '#ffd26a',
      life: 1.2,
      maxLife: 1.2,
    });

    if (Math.random() < 0.45) {
      this.spawnUpgradeCapsule(ufoCenterX, ufoCenterY);
    }
  }

  private damageInvader(inv: Invader, damage = 1): void {
    if (!inv.alive) return;
    inv.hp -= damage;

    const cx = inv.x + inv.width / 2;
    const cy = inv.y + inv.height / 2;

    if (inv.hp > 0) {
      // Multi-HP alien absorbed a hit — flash white, spark in its neon hue, and update HP bar
      inv.hitFlashTimer = 0.085;
      if (inv.maxHp >= 4) {
        this.sound.playShieldHit();
      } else {
        this.sound.playBunkerHit();
      }
      this.spawnParticles(cx, cy, inv.topColor, 7, 50, 150, 2.3, true);
      this.spawnParticles(cx, cy, '#ffffff', 4, 35, 110, 1.8);
      return;
    }

    inv.alive = false;
    this.sound.playInvaderExplosion(inv.spriteKind);
    this.addScore(inv.points);
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.016);
    this.explosionFlashes.push({
      x: cx - (13 * INVADER_PIXEL_SCALE) / 2,
      y: cy - (8 * INVADER_PIXEL_SCALE) / 2,
      color: inv.topColor,
      scale: INVADER_PIXEL_SCALE,
      life: 0.14,
      maxLife: 0.14,
    });
    this.spawnParticles(cx, cy, inv.topColor, 11, 55, 185, 3, true);
    this.spawnParticles(cx, cy, inv.bottomColor, 6, 40, 145, 2.5);

    const dropChance = inv.maxHp >= 4 ? 0.24 : UPGRADE_DROP_CHANCE;
    if (Math.random() < dropChance) {
      this.spawnUpgradeCapsule(cx, cy);
    }
  }

  private spawnUpgradeCapsule(cx: number, cy: number): void {
    const width = 36;
    const height = 16;
    this.capsules.push({
      x: Math.round(cx - width / 2),
      y: Math.round(cy - height / 2),
      width,
      height,
      vy: 108,
      phase: Math.random() * Math.PI * 2,
      active: true,
    });
    this.sound.playCapsuleDrop();
  }

  private countAliveInvaders(): number {
    let count = 0;
    for (const inv of this.invaders) {
      if (inv.alive) count++;
    }
    return count;
  }

  private updateInvaders(dt: number): void {
    for (const inv of this.invaders) {
      if (inv.alive && inv.hitFlashTimer > 0) {
        inv.hitFlashTimer = Math.max(0, inv.hitFlashTimer - dt);
      }
    }

    const aliveCount = this.countAliveInvaders();
    if (aliveCount === 0) {
      this.wavesCleared += 1;
      this.phase = 'WAVE_CLEAR';
      this.waveClearTimer = 2.2;
      this.projectiles = [];
      this.rockets = [];
      this.sound.setMusicMode('STOPPED');
      this.sound.playWaveClear();
      this.emitHud();
      return;
    }

    if (!this.player.alive) {
      return;
    }

    // Adaptive cyberpunk music tempo & pitch tension
    let lowestY = 0;
    for (const inv of this.invaders) {
      if (inv.alive && inv.y + inv.height > lowestY) {
        lowestY = inv.y + inv.height;
      }
    }
    const remainingFactor = 1 - aliveCount / this.waveInitialCount;
    const descentFactor = Math.max(0, Math.min(1, (lowestY - 260) / (PLAYER_BASE_Y - 310)));
    const waveFactor = Math.min((this.wave - 1) * 0.055, 0.24);
    const tension = Math.min(1, remainingFactor * 0.56 + descentFactor * 0.44 + waveFactor);
    this.sound.updateMusicTension(tension);

    // Progressive per-level march acceleration (each new level becomes noticeably faster!)
    const ratio = aliveCount / this.waveInitialCount;
    const waveSpeedFactor = Math.pow(0.86, Math.min(this.wave - 1, 10));
    const stepInterval = Math.max(0.038, (0.044 + Math.pow(ratio, 1.35) * 0.6) * waveSpeedFactor);

    this.marchTimer -= dt;
    if (this.marchTimer <= 0) {
      this.marchTimer = stepInterval;
      this.invaderAnimFrame = this.invaderAnimFrame === 0 ? 1 : 0;
      this.sound.playMarchStep(this.marchStepCount);
      this.marchStepCount += 1;

      const stepX = aliveCount <= 4 ? 14 : 11 + Math.min(this.wave - 1, 4);
      let minX = Infinity;
      let maxX = -Infinity;
      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        if (inv.x < minX) minX = inv.x;
        if (inv.x + inv.width > maxX) maxX = inv.x + inv.width;
      }

      const willHitRight = this.marchDir === 1 && maxX + stepX >= CANVAS_WIDTH - 24;
      const willHitLeft = this.marchDir === -1 && minX - stepX <= 24;

      if (willHitRight || willHitLeft) {
        this.marchDir = this.marchDir === 1 ? -1 : 1;
        const dropAmount = 17 + Math.min(this.wave - 1, 4) * 1.5;
        for (const inv of this.invaders) {
          if (inv.alive) {
            inv.y += dropAmount;
          }
        }
      } else {
        for (const inv of this.invaders) {
          if (inv.alive) {
            inv.x += this.marchDir * stepX;
          }
        }
      }

      for (const inv of this.invaders) {
        if (!inv.alive) continue;
        if (inv.y + inv.height >= PLAYER_BASE_Y - 42) {
          this.lives = 0;
          this.killPlayerLife();
          return;
        }
      }
    }

    // Escalating enemy fire cadence & volley cap per level
    this.enemyFireTimer -= dt;
    const maxEnemyBullets = Math.min(3 + Math.floor(this.wave * 0.7), 8);
    const activeEnemyBullets = this.projectiles.filter((p) => p.active && !p.fromPlayer).length;

    if (this.enemyFireTimer <= 0 && activeEnemyBullets < maxEnemyBullets) {
      this.fireEnemyLightning();
      const baseInterval = Math.max(0.24, 0.92 - (this.wave - 1) * 0.095);
      const countFactor = 0.5 + ratio * 0.52;
      this.enemyFireTimer = baseInterval * countFactor * (0.72 + Math.random() * 0.48);
    }
  }

  private fireEnemyLightning(): void {
    const bottomByCol = new Map<number, Invader>();
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      const current = bottomByCol.get(inv.col);
      if (!current || inv.row > current.row) {
        bottomByCol.set(inv.col, inv);
      }
    }

    const shooters = Array.from(bottomByCol.values());
    if (shooters.length === 0) return;

    // Higher waves aim more intelligently at the player!
    const aimBias = Math.min(0.7, 0.38 + (this.wave - 1) * 0.06);
    let shooter: Invader;
    if (Math.random() < aimBias) {
      const playerCenterX = this.player.x + this.player.width / 2;
      shooter = shooters.reduce((best, cand) => {
        const bestDist = Math.abs(best.x + best.width / 2 - playerCenterX);
        const candDist = Math.abs(cand.x + cand.width / 2 - playerCenterX);
        return candDist < bestDist ? cand : best;
      });
    } else {
      shooter = shooters[Math.floor(Math.random() * shooters.length)];
    }

    const baseSpeed = 265 + Math.min(this.wave - 1, 10) * 22;
    const spec = ALIEN_PROJECTILE_SPECS[shooter.spriteKind];
    const shooterCenterX = shooter.x + shooter.width / 2;
    const sx = Math.round(shooterCenterX - spec.width / 2);
    const sy = Math.round(shooter.y + shooter.height + 2);

    // Muzzle flash matched to the firing alien's signature projectile hue
    this.spawnParticles(shooterCenterX, sy, spec.primaryColor, 7, 30, 95, 2.2, true, true);
    this.sound.playEnemyLightning();

    if (spec.kind === 'CRIMSON_DART') {
      // 50-pt Forked Sniper: twin angled razor-sharp crimson laser darts
      for (const vx of [-56, 56]) {
        this.projectiles.push({
          x: sx,
          y: sy,
          vx,
          vy: baseSpeed + spec.speedBonus,
          width: spec.width,
          height: spec.height,
          fromPlayer: false,
          enemyKind: spec.kind,
          pierceRemaining: 1,
          animFrame: 0,
          animTimer: 0.055,
          active: true,
        });
      }
    } else if (spec.kind === 'PURPLE_SHURIKEN') {
      // 15-pt Void Drone: spinning violet shuriken with subtle angled lead toward player
      const playerCenterX = this.player.x + this.player.width / 2;
      const aimedVx = Math.max(-46, Math.min(46, (playerCenterX - shooterCenterX) * 0.22));
      this.projectiles.push({
        x: sx,
        y: sy,
        vx: aimedVx,
        vy: baseSpeed + spec.speedBonus,
        width: spec.width,
        height: spec.height,
        fromPlayer: false,
        enemyKind: spec.kind,
        pierceRemaining: 1,
        animFrame: 0,
        animTimer: 0.06,
        active: true,
      });
    } else {
      this.projectiles.push({
        x: sx,
        y: sy,
        vx: 0,
        vy: baseSpeed + spec.speedBonus,
        width: spec.width,
        height: spec.height,
        fromPlayer: false,
        enemyKind: spec.kind,
        phase: spec.kind === 'GREEN_HELIX' ? Math.random() * Math.PI * 2 : undefined,
        pierceRemaining: 1,
        animFrame: 0,
        animTimer: 0.06,
        active: true,
      });
    }
  }

  private updateProjectiles(dt: number): void {
    for (const proj of this.projectiles) {
      if (!proj.active) continue;

      if (!proj.fromPlayer && proj.enemyKind === 'GREEN_HELIX') {
        // 20-pt Neon Raider acid helix gently weaves as it descends
        proj.phase = (proj.phase ?? 0) + dt * 11;
        proj.x += Math.cos(proj.phase) * 58 * dt;
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (!proj.fromPlayer) {
        proj.animTimer -= dt;
        if (proj.animTimer <= 0) {
          proj.animFrame = proj.animFrame === 0 ? 1 : 0;
          proj.animTimer = 0.06;
        }
      }

      if (proj.y + proj.height < 52 || proj.x < -20 || proj.x > CANVAS_WIDTH + 20) {
        proj.active = false;
        if (proj.fromPlayer && proj.y < 60) {
          this.spawnParticles(proj.x + proj.width / 2, 56, COLORS.cyan, 4, 25, 80, 2);
        }
        continue;
      }

      if (proj.y + proj.height >= GROUND_Y) {
        proj.active = false;
        this.spawnEnemyImpactBurst(proj.x + proj.width / 2, GROUND_Y - 3, proj.enemyKind);
        continue;
      }

      if (proj.fromPlayer) {
        if (
          this.ufo.active &&
          this.rectsOverlap(
            proj.x,
            proj.y,
            proj.width,
            proj.height,
            this.ufo.x,
            this.ufo.y,
            this.ufo.width,
            this.ufo.height
          )
        ) {
          proj.active = false;
          this.destroyUfo();
          continue;
        }

        for (const inv of this.invaders) {
          if (!inv.alive) continue;
          if (proj.hitInvaderIds?.has(inv.id)) continue;

          if (
            this.rectsOverlap(
              proj.x,
              proj.y,
              proj.width,
              proj.height,
              inv.x,
              inv.y,
              inv.width,
              inv.height
            )
          ) {
            this.damageInvader(inv, 1);
            proj.hitInvaderIds?.add(inv.id);
            proj.pierceRemaining -= 1;

            if (proj.isMega) {
              this.spawnParticles(
                inv.x + inv.width / 2,
                inv.y + inv.height / 2,
                COLORS.cyan,
                10,
                60,
                190,
                3,
                true
              );
            }

            if (proj.pierceRemaining <= 0) {
              proj.active = false;
              break;
            }
          }
        }
      } else {
        if (
          this.player.alive &&
          this.player.invulnerableTimer <= 0 &&
          this.rectsOverlap(
            proj.x + 1,
            proj.y + 3,
            proj.width - 2,
            proj.height - 4,
            this.player.x + 5,
            this.player.y + 8,
            this.player.width - 10,
            this.player.height - 8
          )
        ) {
          proj.active = false;
          this.spawnEnemyImpactBurst(
            proj.x + proj.width / 2,
            proj.y + proj.height / 2,
            proj.enemyKind
          );
          this.handlePlayerHit();
          break;
        }
      }
    }

    // Mid-air plasma vs enemy projectile interception -> color-matched starburst!
    for (const pShot of this.projectiles) {
      if (!pShot.active || !pShot.fromPlayer) continue;
      for (const eShot of this.projectiles) {
        if (!eShot.active || eShot.fromPlayer) continue;
        if (
          this.rectsOverlap(
            pShot.x - 1,
            pShot.y,
            pShot.width + 2,
            pShot.height,
            eShot.x,
            eShot.y,
            eShot.width,
            eShot.height
          )
        ) {
          if (!pShot.isMega) {
            pShot.active = false;
          }
          eShot.active = false;
          this.spawnEnemyImpactBurst(
            (pShot.x + eShot.x) / 2,
            (pShot.y + eShot.y) / 2,
            eShot.enemyKind
          );
          this.sound.playBunkerHit();
          break;
        }
      }
    }

    this.projectiles = this.projectiles.filter((p) => p.active);
  }

  private handlePlayerHit(): void {
    const cx = this.player.x + this.player.width / 2;
    const cy = PLAYER_BASE_Y - 22;

    if (this.player.tier >= 3 && this.player.shieldReady) {
      this.player.shieldReady = false;
      this.player.shieldRechargeTimer = SHIELD_RECHARGE_SECONDS;
      this.player.invulnerableTimer = 1.05;
      this.hitStopTimer = 0.04;
      this.triggerShake(4.5, 0.2);
      this.sound.playShieldHit();
      this.spawnParticles(cx, cy, COLORS.cyan, 22, 70, 230, 3, true, true);
      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 14,
        maxRadius: 62,
        color: COLORS.cyan,
        life: 0.3,
        maxLife: 0.3,
      });
      this.floatingTexts.push({
        x: cx,
        y: cy - 30,
        text: 'SHIELD HIT!',
        color: '#6df9ff',
        life: 1.05,
        maxLife: 1.05,
      });
      this.emitHud();
      return;
    }

    if (this.player.tier > 1) {
      const prevTier = this.player.tier;
      const nextTier = (prevTier - 1) as ShipTier;
      this.setPlayerTier(nextTier);
      this.player.invulnerableTimer = 1.85;
      this.hitStopTimer = 0.055;
      this.triggerShake(6, 0.28);
      this.sound.playDowngrade();
      this.spawnParticles(cx, cy, '#ff4fd8', 20, 60, 210, 3, true);
      this.spawnParticles(cx, cy, COLORS.cyan, 12, 50, 170, 2.5);
      this.floatingTexts.push({
        x: cx,
        y: cy - 30,
        text: `DOWNGRADE · TYPE ${nextTier}`,
        color: '#ff6bd6',
        life: 1.25,
        maxLife: 1.25,
      });
      return;
    }

    this.lives = Math.max(0, this.lives - 1);
    this.killPlayerLife();
  }

  private killPlayerLife(): void {
    this.player.alive = false;
    this.player.respawnTimer = 1.1;
    this.player.explosionFrame = 0;
    this.player.explosionAnimTimer = 0.09;
    this.hitStopTimer = 0.085;
    this.triggerShake(8, 0.36);
    this.sound.playPlayerExplosion();

    const cx = this.player.x + this.player.width / 2;
    const cy = PLAYER_BASE_Y - 20;
    this.spawnParticles(cx, cy, COLORS.cyan, 24, 65, 240, 3.5, true, true);
    this.spawnParticles(cx, cy, '#ff4fd8', 16, 55, 195, 3, true);
    this.spawnParticles(cx, cy, '#ffffff', 12, 45, 180, 2.5);

    this.emitHud();
  }

  private triggerGameOver(): void {
    this.phase = 'GAME_OVER';
    this.sound.setMusicMode('STOPPED');
    this.sound.playGameOver();
    this.clearInputs();
    this.emitHud();
  }

  private rectsOverlap(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  // ── RENDERING ──────────────────────────────────────────────────────────

  private render(): void {
    const ctx = this.ctx;

    ctx.save();

    if (this.shakeTimer > 0 && this.shakeDuration > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / this.shakeDuration);
      const sx = (Math.random() * 2 - 1) * mag;
      const sy = (Math.random() * 2 - 1) * mag;
      ctx.translate(sx, sy);
    }

    // 1. Rainy Cyberpunk City Skyline Backdrop with dynamic 3-layer raindrops
    this.backdrop.render(ctx);

    // 2. Classic In-CRT Arcade Top & Bottom HUD (matching Reference Image)
    this.renderClassicArcadeHud(ctx);

    // 3. Unobstructed Open-Skyline Playfield Entities
    if (this.phase !== 'TITLE') {
      this.renderUfo(ctx);
      this.renderInvaders(ctx);
      this.renderCapsules(ctx);
      this.renderExplosionFlashes(ctx);
      this.renderShockwaves(ctx);
      this.renderPlayer(ctx);
      this.renderProjectiles(ctx);
      this.renderRockets(ctx);
      this.renderParticles(ctx);
      this.renderFloatingTexts(ctx);
    }

    ctx.restore();
  }

  private renderClassicArcadeHud(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textBaseline = 'top';

    // Exact chunky retro arcade font matching Reference Image 1
    ctx.textAlign = 'center';
    ctx.font = '700 14px "Press Start 2P", "Silkscreen", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.32)';
    ctx.shadowBlur = 4;

    ctx.fillText('SCORE <1>', 206, 16);
    ctx.fillText('HI-SCORE', 400, 16);
    ctx.fillText('SCORE <2>', 594, 16);

    ctx.font = '700 15px "Press Start 2P", "Silkscreen", monospace';
    ctx.fillStyle = '#b4c2d4';
    ctx.shadowBlur = 2;
    ctx.fillText(formatArcadeNumber(this.score), 206, 40);
    ctx.fillText(formatArcadeNumber(this.highScore), 400, 40);
    ctx.fillText('000,000', 594, 40);

    // Glowing cyan WAVE XX on upper right
    if (this.phase !== 'TITLE') {
      ctx.textAlign = 'right';
      ctx.font = '700 14px "Press Start 2P", "Silkscreen", monospace';
      ctx.fillStyle = '#58f7ff';
      ctx.shadowColor = 'rgba(0, 240, 255, 0.85)';
      ctx.shadowBlur = 11;
      ctx.fillText(`WAVE ${String(this.wave).padStart(2, '0')}`, 680, 98);
    }

    // Glowing cyan bottom baseline splitting cleanly around player ship center
    const shipCx = this.player.x + this.player.width / 2;
    const gapHalf = this.phase !== 'TITLE' && this.player.alive ? 38 : 0;
    const lineLeftStart = 122;
    const lineRightEnd = 678;

    ctx.fillStyle = '#4ff6ff';
    ctx.shadowColor = 'rgba(0, 246, 255, 0.88)';
    ctx.shadowBlur = 10;

    if (gapHalf > 0) {
      const leftEnd = Math.max(lineLeftStart, Math.round(shipCx - gapHalf));
      const rightStart = Math.min(lineRightEnd, Math.round(shipCx + gapHalf));
      if (leftEnd > lineLeftStart) {
        ctx.fillRect(lineLeftStart, GROUND_Y, leftEnd - lineLeftStart, 2.5);
      }
      if (lineRightEnd > rightStart) {
        ctx.fillRect(rightStart, GROUND_Y, lineRightEnd - rightStart, 2.5);
      }
    } else {
      ctx.fillRect(lineLeftStart, GROUND_Y, lineRightEnd - lineLeftStart, 2.5);
    }

    // Footer Left: Remaining lives number + glowing green mini ship icons
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px "Press Start 2P", "Silkscreen", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
    ctx.shadowBlur = 4;
    ctx.fillText(String(this.lives), 134, 616);

    const iconStartX = 166;
    for (let i = 0; i < Math.max(0, this.lives); i++) {
      drawSprite(
        ctx,
        MINI_LIFE_SHIP_SPRITE,
        iconStartX + i * 32,
        608,
        2.3,
        COLORS.greenLife,
        'rgba(77, 255, 107, 0.78)',
        9
      );
    }

    // Footer Right: CREDIT 01
    ctx.textAlign = 'right';
    ctx.font = '700 15px "Press Start 2P", "Silkscreen", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
    ctx.shadowBlur = 4;
    ctx.fillText('CREDIT 01', 666, 616);

    ctx.restore();
  }

  private renderUfo(ctx: CanvasRenderingContext2D): void {
    if (!this.ufo.active) return;
    drawCyberUfo(ctx, this.ufo.x, this.ufo.y, this.ufo.width, this.ufo.height, this.elapsedTime);
  }

  private renderInvaders(ctx: CanvasRenderingContext2D): void {
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      const matrix = INVADER_SPRITES[inv.spriteKind][this.invaderAnimFrame];
      drawGradientSprite(
        ctx,
        matrix,
        inv.x,
        inv.y,
        INVADER_PIXEL_SCALE,
        inv.topColor,
        inv.bottomColor,
        inv.glowColor,
        inv.hitFlashTimer > 0,
        inv.hp,
        inv.maxHp
      );
    }
  }

  private renderCapsules(ctx: CanvasRenderingContext2D): void {
    for (const cap of this.capsules) {
      if (!cap.active) continue;
      drawUpgradeCapsule(ctx, cap.x, cap.y, cap.width, cap.height, this.elapsedTime);
    }
  }

  private renderExplosionFlashes(ctx: CanvasRenderingContext2D): void {
    for (const ef of this.explosionFlashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, ef.life / ef.maxLife);
      drawSprite(ctx, INVADER_EXPLOSION_SPRITE, ef.x, ef.y, ef.scale, ef.color, ef.color, 12);
      ctx.restore();
    }
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const sw of this.shockwaves) {
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const cx = this.player.x + this.player.width / 2;

    if (!this.player.alive) {
      if (this.player.respawnTimer > 0.35) {
        const expSprite = PLAYER_EXPLOSION_FRAMES[this.player.explosionFrame];
        drawSprite(
          ctx,
          expSprite,
          cx - (15 * INVADER_PIXEL_SCALE) / 2,
          PLAYER_BASE_Y - 30,
          INVADER_PIXEL_SCALE,
          '#ff4fd8',
          'rgba(255, 79, 216, 0.85)',
          14
        );
      }
      return;
    }

    if (this.player.invulnerableTimer > 0) {
      const blinkOn = Math.floor(this.player.invulnerableTimer * 16) % 2 === 0;
      if (!blinkOn) return;
    }

    const muzzleIntensity = this.player.muzzleFlashTimer / 0.11;
    const shieldCharge =
      this.player.tier >= 3
        ? this.player.shieldReady
          ? 1
          : Math.max(0, 1 - this.player.shieldRechargeTimer / SHIELD_RECHARGE_SECONDS)
        : 0;

    drawCyberShip(
      ctx,
      cx,
      PLAYER_BASE_Y,
      this.player.tier,
      this.elapsedTime,
      muzzleIntensity,
      this.player.shieldReady,
      shieldCharge
    );
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      if (proj.fromPlayer) {
        drawPlayerPlasmaBolt(ctx, proj.x, proj.y, proj.width, proj.height, proj.isMega);
      } else {
        drawEnemyProjectile(
          ctx,
          proj.enemyKind ?? 'PINK_LIGHTNING',
          proj.x,
          proj.y,
          proj.width,
          proj.height,
          proj.vx,
          proj.vy,
          proj.animFrame,
          this.elapsedTime
        );
      }
    }
  }

  private renderRockets(ctx: CanvasRenderingContext2D): void {
    for (const r of this.rockets) {
      if (!r.active) continue;
      drawHomingRocket(ctx, r.x, r.y, r.vx, r.vy);
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.spark) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowBlur = 0;
      }

      if (p.streak) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.4, p.size * 0.7);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
    }
    ctx.restore();
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.font = '700 11px "Press Start 2P", "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 9;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.restore();
  }
}
