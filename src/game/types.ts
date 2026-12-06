export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'WAVE_CLEAR' | 'GAME_OVER';

export type ShipTier = 1 | 2 | 3 | 4 | 5;

export type InvaderSpriteKind =
  | 'TOP_PINK'
  | 'MID_GREEN'
  | 'LOWER_PURPLE'
  | 'BOTTOM_ORANGE'
  | 'ELITE_ARMORED'
  | 'SNIPER_CRIMSON';

export interface ShipTierInfo {
  tier: ShipTier;
  name: string;
  weaponLabel: string;
  width: number;
  height: number;
}

export const SHIP_TIERS: Record<ShipTier, ShipTierInfo> = {
  1: { tier: 1, name: 'SCOUT', weaponLabel: 'Light Plasma Gun', width: 44, height: 42 },
  2: { tier: 2, name: 'FIGHTER', weaponLabel: 'Dual Laser Cannons', width: 52, height: 44 },
  3: { tier: 3, name: 'ASSAULT', weaponLabel: '3x Blaster + Shield', width: 58, height: 46 },
  4: { tier: 4, name: 'DESTROYER', weaponLabel: 'Quad Cannons + Rockets', width: 66, height: 50 },
  5: { tier: 5, name: 'DREADNOUGHT', weaponLabel: 'Mega Cannon + Drones', width: 76, height: 54 },
};

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  wave: number;
  waveTitle: string;
  nextWaveTitle: string;
  lives: number;
  shipTier: ShipTier;
  shieldReady: boolean;
  shieldCharge: number;
  isNewHighScore: boolean;
  wavesCleared: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  fire: boolean;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  tier: ShipTier;
  alive: boolean;
  respawnTimer: number;
  invulnerableTimer: number;
  muzzleFlashTimer: number;
  shieldReady: boolean;
  shieldRechargeTimer: number;
  rocketTimer: number;
  droneFireTimer: number;
  explosionFrame: number;
  explosionAnimTimer: number;
}

export interface Invader {
  id: number;
  row: number;
  col: number;
  points: number;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  topColor: string;
  bottomColor: string;
  glowColor: string;
  spriteKind: InvaderSpriteKind;
  x: number;
  y: number;
  width: number;
  height: number;
  alive: boolean;
}

export type EnemyProjectileKind =
  | 'ORANGE_ORB'
  | 'PURPLE_SHURIKEN'
  | 'GREEN_HELIX'
  | 'PINK_LIGHTNING'
  | 'CRIMSON_DART'
  | 'ELITE_DISRUPTOR';

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  fromPlayer: boolean;
  isMega?: boolean;
  isDrone?: boolean;
  enemyKind?: EnemyProjectileKind;
  phase?: number;
  pierceRemaining: number;
  hitInvaderIds?: Set<number>;
  animFrame: number;
  animTimer: number;
  active: boolean;
}

export interface HomingRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  active: boolean;
  trailTimer: number;
}

export interface UpgradeCapsule {
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  phase: number;
  active: boolean;
}

export interface Ufo {
  active: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  points: number;
  trailTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  spark?: boolean;
  streak?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ExplosionFlash {
  x: number;
  y: number;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 640;
export const GROUND_Y = 594;
export const PLAYER_BASE_Y = 576;
export const UFO_Y = 92;
export const SHIELD_RECHARGE_SECONDS = 8.5;
export const UPGRADE_DROP_CHANCE = 0.13;
export const HIGH_SCORE_STORAGE_KEY = 'space_invaders_crt_high_score_v1';
