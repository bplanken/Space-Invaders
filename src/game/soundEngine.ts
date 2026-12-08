import { InvaderSpriteKind, ShipTier } from './types';

export type MusicMode = 'STOPPED' | 'PLAYING' | 'PAUSED';

const SFX_MUTE_STORAGE_KEY = 'space_invaders_sfx_muted_v1';
const MUSIC_MUTE_STORAGE_KEY = 'space_invaders_music_muted_v2';
const PLAYER_LASER_SFX_SRCS: Record<ShipTier, string> = {
  1: `${import.meta.env.BASE_URL}assets/aistudio/169989__peepholecircus__laser-bolt_9b6c23aa.mp3`,
  2: `${import.meta.env.BASE_URL}assets/aistudio/laser02_ceaf32d3.wav`,
  3: `${import.meta.env.BASE_URL}assets/aistudio/laser03_b03a3cfb.wav`,
  4: `${import.meta.env.BASE_URL}assets/aistudio/laser04_29780041.wav`,
  5: `${import.meta.env.BASE_URL}assets/aistudio/laser05_aa25a217.wav`,
};
const ALL_SHIP_TIERS: readonly ShipTier[] = [1, 2, 3, 4, 5];
const BONUS_COLLECT_SFX_SRC = `${import.meta.env.BASE_URL}assets/aistudio/bonus_4d9ffaf4.wav`;
const PLAYER_DEATH_SFX_SRC = `${import.meta.env.BASE_URL}assets/aistudio/death_80364413.mp3`;
const GAME_OVER_01_SFX_SRC = `${import.meta.env.BASE_URL}assets/aistudio/gameover01_ef4e9ca1.wav`;
const GAME_OVER_02_SFX_SRC = `${import.meta.env.BASE_URL}assets/aistudio/gameover02_08461e50.wav`;
const ENEMY_EXPLOSION_SFX_SRC = `${import.meta.env.BASE_URL}assets/aistudio/explode03_851c2687.wav`;

// Helper to convert MIDI note number to frequency (Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 32-step (2-bar) dark 80s cyberpunk bassline in D minor (MIDI notes)
// Driving octave synthwave pulse: D2 -> F2 -> Bb1 -> A1 -> G1 -> A1
const BASS_PATTERN: readonly number[] = [
  38, 38, 50, 38, 38, 38, 50, 41,
  38, 38, 50, 38, 41, 38, 45, 43,
  34, 34, 46, 34, 34, 34, 46, 36,
  31, 31, 43, 31, 33, 33, 45, 37,
];

// 32-step subtle cyberpunk synth arpeggio (0 = rest)
const ARP_PATTERN: readonly number[] = [
  62, 65, 69, 72, 69, 65, 62, 69,
  62, 65, 69, 74, 72, 69, 65, 62,
  58, 62, 65, 69, 65, 62, 58, 65,
  55, 58, 62, 65, 57, 61, 64, 69,
];

/**
 * Complete procedural Web Audio API retro arcade sound & adaptive cyberpunk music engine.
 * Zero external audio assets — all SFX and music synthesized natively in real time.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private playerLaserBuffers = new Map<ShipTier, AudioBuffer>();
  private playerLaserBytesPromises = new Map<ShipTier, Promise<ArrayBuffer | null>>();
  private playerLaserDecoding = new Set<ShipTier>();
  private bonusCollectBuffer: AudioBuffer | null = null;
  private bonusCollectBytesPromise: Promise<ArrayBuffer | null> | null = null;
  private bonusCollectDecoding = false;
  private playerDeathBuffer: AudioBuffer | null = null;
  private playerDeathBytesPromise: Promise<ArrayBuffer | null> | null = null;
  private playerDeathDecoding = false;
  private enemyExplosionBuffer: AudioBuffer | null = null;
  private enemyExplosionBytesPromise: Promise<ArrayBuffer | null> | null = null;
  private enemyExplosionDecoding = false;
  private gameOver01Buffer: AudioBuffer | null = null;
  private gameOver01BytesPromise: Promise<ArrayBuffer | null> | null = null;
  private gameOver01Decoding = false;
  private gameOver02Buffer: AudioBuffer | null = null;
  private gameOver02BytesPromise: Promise<ArrayBuffer | null> | null = null;
  private gameOver02Decoding = false;
  private activeGameOverSources: AudioBufferSourceNode[] = [];

  private sfxMuted = false;
  private musicMuted = false;

  // Continuous UFO warble nodes
  private ufoOsc: OscillatorNode | null = null;
  private ufoLfo: OscillatorNode | null = null;
  private ufoGain: GainNode | null = null;
  private ufoActive = false;

  // Adaptive chiptune music sequencer state
  private musicMode: MusicMode = 'STOPPED';
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private musicTension = 0; // 0.0 (calm start) .. 1.0 (critical low/last aliens)

  // Classic 4-note invader march bass sequence (Hz)
  private readonly marchNotes = [92.5, 82.41, 73.42, 65.41];

  constructor() {
    try {
      this.sfxMuted = window.localStorage.getItem(SFX_MUTE_STORAGE_KEY) === 'true';
      this.musicMuted = window.localStorage.getItem(MUSIC_MUTE_STORAGE_KEY) === 'true';
    } catch {
      this.sfxMuted = false;
      this.musicMuted = false;
    }

    // Pre-fetch all 5 ship tier laser SFX & bonus pickup SFX bytes immediately for instant decode
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      for (const tier of ALL_SHIP_TIERS) {
        const promise = fetch(PLAYER_LASER_SFX_SRCS[tier])
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .catch(() => null);
        this.playerLaserBytesPromises.set(tier, promise);
      }
      this.bonusCollectBytesPromise = fetch(BONUS_COLLECT_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this.playerDeathBytesPromise = fetch(PLAYER_DEATH_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this.enemyExplosionBytesPromise = fetch(ENEMY_EXPLOSION_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this.gameOver01BytesPromise = fetch(GAME_OVER_01_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
      this.gameOver02BytesPromise = fetch(GAME_OVER_02_SFX_SRC)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => null);
    }
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    try {
      window.localStorage.setItem(SFX_MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage failures
    }

    if (this.sfxGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(muted ? 0 : 0.9, now, 0.015);
    }

    if (muted) {
      this.stopUfoHum();
    } else if (this.ufoActive && this.musicMode === 'PLAYING') {
      this.startUfoHum();
    }
  }

  public toggleSfxMute(): boolean {
    this.setSfxMuted(!this.sfxMuted);
    return this.sfxMuted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    try {
      window.localStorage.setItem(MUSIC_MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage failures
    }
    this.applyMusicMix();
  }

  public toggleMusicMute(): boolean {
    this.setMusicMuted(!this.musicMuted);
    return this.musicMuted;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();

      // Master compressor keeps stacked lasers, rockets, drones, and bassline punchy without clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.88;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = this.sfxMuted ? 0 : 0.9;

      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = 2800;

      const musicGain = ctx.createGain();
      musicGain.gain.value = 0;

      sfxGain.connect(masterGain);
      musicFilter.connect(musicGain);
      musicGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.sfxGain = sfxGain;
      this.musicFilter = musicFilter;
      this.musicGain = musicGain;

      this.decodeAllPlayerLasers(ctx);
      this.decodeBonusCollect(ctx);
      this.decodePlayerDeath(ctx);
      this.decodeEnemyExplosion(ctx);
      this.decodeGameOverSequence(ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private decodePlayerDeath(ctx: AudioContext): void {
    if (this.playerDeathBuffer || this.playerDeathDecoding || !this.playerDeathBytesPromise) return;
    this.playerDeathDecoding = true;
    void this.playerDeathBytesPromise
      .then((raw) => {
        if (!raw) return null;
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.playerDeathBuffer = decoded;
        }
      })
      .catch(() => {
        // Keep synthesized fallback if decode fails
      })
      .finally(() => {
        this.playerDeathDecoding = false;
      });
  }

  private decodeBonusCollect(ctx: AudioContext): void {
    if (this.bonusCollectBuffer || this.bonusCollectDecoding || !this.bonusCollectBytesPromise) return;
    this.bonusCollectDecoding = true;
    void this.bonusCollectBytesPromise
      .then((raw) => {
        if (!raw) return null;
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.bonusCollectBuffer = decoded;
        }
      })
      .catch(() => {
        // Keep synthesized fallback if decode fails
      })
      .finally(() => {
        this.bonusCollectDecoding = false;
      });
  }

  private decodeAllPlayerLasers(ctx: AudioContext): void {
    for (const tier of ALL_SHIP_TIERS) {
      this.decodePlayerLaser(ctx, tier);
    }
  }

  private decodePlayerLaser(ctx: AudioContext, tier: ShipTier): void {
    if (this.playerLaserBuffers.has(tier) || this.playerLaserDecoding.has(tier)) return;
    const bytesPromise = this.playerLaserBytesPromises.get(tier);
    if (!bytesPromise) return;

    this.playerLaserDecoding.add(tier);
    void bytesPromise
      .then((raw) => {
        if (!raw) return null;
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.playerLaserBuffers.set(tier, decoded);
        }
      })
      .catch(() => {
        // Keep synthesized fallback if decode fails
      })
      .finally(() => {
        this.playerLaserDecoding.delete(tier);
      });
  }

  private decodeEnemyExplosion(ctx: AudioContext): void {
    if (this.enemyExplosionBuffer || this.enemyExplosionDecoding || !this.enemyExplosionBytesPromise) {
      return;
    }

    this.enemyExplosionDecoding = true;
    void this.enemyExplosionBytesPromise
      .then((raw) => {
        if (!raw) return null;
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        if (decoded) {
          this.enemyExplosionBuffer = decoded;
        }
      })
      .catch(() => {
        // Keep synthesized fallback if decode fails
      })
      .finally(() => {
        this.enemyExplosionDecoding = false;
      });
  }

  private decodeGameOverSequence(ctx: AudioContext): void {
    if (!this.gameOver01Buffer && !this.gameOver01Decoding && this.gameOver01BytesPromise) {
      this.gameOver01Decoding = true;
      void this.gameOver01BytesPromise
        .then((raw) => (raw ? ctx.decodeAudioData(raw.slice(0)) : null))
        .then((decoded) => {
          if (decoded) {
            this.gameOver01Buffer = decoded;
          }
        })
        .catch(() => {
          // Keep synthesized fallback if decode fails
        })
        .finally(() => {
          this.gameOver01Decoding = false;
        });
    }

    if (!this.gameOver02Buffer && !this.gameOver02Decoding && this.gameOver02BytesPromise) {
      this.gameOver02Decoding = true;
      void this.gameOver02BytesPromise
        .then((raw) => (raw ? ctx.decodeAudioData(raw.slice(0)) : null))
        .then((decoded) => {
          if (decoded) {
            this.gameOver02Buffer = decoded;
          }
        })
        .catch(() => {
          // Keep synthesized fallback if decode fails
        })
        .finally(() => {
          this.gameOver02Decoding = false;
        });
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.8);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  // ── ADAPTIVE CYBERPUNK CHIPTUNE MUSIC LOOP ─────────────────────────────

  public setMusicMode(mode: MusicMode, resetLoop = false): void {
    this.musicMode = mode;

    if (resetLoop) {
      this.currentStep = 0;
      this.musicTension = 0;
    }

    if (mode === 'STOPPED') {
      this.stopMusicScheduler();
      this.applyMusicMix();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.applyMusicMix();

    if (this.schedulerTimer === null) {
      this.nextStepTime = ctx.currentTime + 0.05;
      this.schedulerTimer = window.setInterval(() => this.runMusicScheduler(), 32);
    }
  }

  public updateMusicTension(tension: number): void {
    this.musicTension = Math.max(0, Math.min(1, tension));
  }

  private applyMusicMix(): void {
    if (!this.ctx || !this.musicGain || !this.musicFilter) return;
    const now = this.ctx.currentTime;

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicFilter.frequency.cancelScheduledValues(now);

    if (this.musicMuted || this.musicMode === 'STOPPED') {
      this.musicGain.gain.setTargetAtTime(0, now, 0.06);
      this.musicFilter.frequency.setTargetAtTime(2400, now, 0.08);
    } else if (this.musicMode === 'PAUSED') {
      // Duck volume & muffle filter warmly while paused
      this.musicGain.gain.setTargetAtTime(0.08, now, 0.07);
      this.musicFilter.frequency.setTargetAtTime(420, now, 0.08);
    } else {
      // Active gameplay mix: clear, driving, leaves generous headroom for SFX
      this.musicGain.gain.setTargetAtTime(0.32, now, 0.08);
      const brightCutoff = 2200 + this.musicTension * 2400;
      this.musicFilter.frequency.setTargetAtTime(brightCutoff, now, 0.12);
    }
  }

  private stopMusicScheduler(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private runMusicScheduler(): void {
    if (!this.ctx || !this.musicFilter || this.musicMode === 'STOPPED') return;
    if (this.ctx.state !== 'running') return;

    const lookAheadSec = 0.12;
    const now = this.ctx.currentTime;

    // Catch up cleanly if browser throttled timers while tab was hidden
    if (this.nextStepTime < now - 0.15) {
      this.nextStepTime = now + 0.03;
    }

    // Dynamic BPM scaling: 116 BPM -> 166 BPM as tension escalates
    const bpm = 116 + this.musicTension * 50;
    const sixteenthSec = 60 / bpm / 4;

    // Subtle pitch tension shift in musical semitones (0 -> +1 -> +2 -> +3)
    const semitoneShift =
      this.musicTension > 0.82 ? 3 : this.musicTension > 0.58 ? 2 : this.musicTension > 0.34 ? 1 : 0;

    // Continuously open master music filter subtly with tension when playing
    if (!this.musicMuted && this.musicMode === 'PLAYING') {
      const targetCutoff = 2200 + this.musicTension * 2600;
      this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.15);
    }

    while (this.nextStepTime < now + lookAheadSec) {
      if (!this.musicMuted) {
        this.scheduleMusicStep(this.currentStep, this.nextStepTime, sixteenthSec, semitoneShift);
      }
      this.nextStepTime += sixteenthSec;
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private scheduleMusicStep(
    step: number,
    time: number,
    stepDur: number,
    semitoneShift: number
  ): void {
    const ctx = this.ctx;
    const dest = this.musicFilter;
    if (!ctx || !dest) return;

    // 1. Driving 80s Cyberpunk Bassline (filtered sawtooth + warm triangle sub)
    const bassMidi = BASS_PATTERN[step] + semitoneShift;
    const bassFreq = midiToFreq(bassMidi);

    const bassSaw = ctx.createOscillator();
    const bassTri = ctx.createOscillator();
    const bassFilt = ctx.createBiquadFilter();
    const bassGain = ctx.createGain();

    bassSaw.type = 'sawtooth';
    bassSaw.frequency.setValueAtTime(bassFreq, time);

    bassTri.type = 'triangle';
    bassTri.frequency.setValueAtTime(bassFreq, time);

    bassFilt.type = 'lowpass';
    const peakCutoff = 680 + this.musicTension * 720;
    bassFilt.frequency.setValueAtTime(peakCutoff, time);
    bassFilt.frequency.exponentialRampToValueAtTime(175, time + stepDur * 0.85);
    bassFilt.Q.value = 3.2;

    const accent = step % 4 === 0 ? 1.15 : step % 2 === 0 ? 0.92 : 0.78;
    bassGain.gain.setValueAtTime(0.001, time);
    bassGain.gain.linearRampToValueAtTime(0.24 * accent, time + 0.008);
    bassGain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 0.92);

    bassSaw.connect(bassFilt);
    bassTri.connect(bassFilt);
    bassFilt.connect(bassGain);
    bassGain.connect(dest);

    bassSaw.start(time);
    bassTri.start(time);
    bassSaw.stop(time + stepDur * 0.96);
    bassTri.stop(time + stepDur * 0.96);

    // 2. Subtle Shimmering Cyberpunk Synth Arpeggio (triangle wave with gentle pluck)
    const arpMidi = ARP_PATTERN[step];
    if (arpMidi > 0 && (step % 2 === 0 || this.musicTension > 0.25)) {
      const arpFreq = midiToFreq(arpMidi + semitoneShift);
      const arpOsc = ctx.createOscillator();
      const arpGain = ctx.createGain();

      arpOsc.type = 'triangle';
      arpOsc.frequency.setValueAtTime(arpFreq, time);

      const arpVol = 0.095 + this.musicTension * 0.04;
      arpGain.gain.setValueAtTime(0.001, time);
      arpGain.gain.linearRampToValueAtTime(arpVol, time + 0.006);
      arpGain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.15);

      arpOsc.connect(arpGain);
      arpGain.connect(dest);

      arpOsc.start(time);
      arpOsc.stop(time + stepDur * 1.2);
    }

    // 3. Subtle Electronic Kick on quarter beats + crisp 8-bit hi-hat on offbeats
    if (step % 4 === 0) {
      const kickOsc = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(118, time);
      kickOsc.frequency.exponentialRampToValueAtTime(38, time + 0.07);
      kickGain.gain.setValueAtTime(0.22, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      kickOsc.connect(kickGain);
      kickGain.connect(dest);
      kickOsc.start(time);
      kickOsc.stop(time + 0.085);
    } else if (step % 4 === 2) {
      const hat = ctx.createBufferSource();
      hat.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, time);
      const hatGain = ctx.createGain();
      hatGain.gain.setValueAtTime(0.055, time);
      hatGain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);
      hat.connect(hp);
      hp.connect(hatGain);
      hatGain.connect(dest);
      hat.start(time);
      hat.stop(time + 0.036);
    }
  }

  // ── PLAYER WEAPON SFX (SCALES WITH SHIP TIER 1–5) ──────────────────────

  public playPlayerFire(tier: ShipTier): void {
    if (this.sfxMuted) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const customBuffer = this.playerLaserBuffers.get(tier);
    if (customBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = customBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(tier === 5 ? 0.72 : 0.65, now);
      src.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      return;
    }

    this.decodePlayerLaser(ctx, tier);

    if (tier === 5) {
      this.playMegaCannon();
      return;
    }

    if (tier <= 2) {
      // Fallback synthesized plasma pew while buffer decodes
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = tier === 1 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(tier === 1 ? 1320 : 1460, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.115);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);

      // Subtle second crisp harmonic for Type 2 dual laser feel
      if (tier === 2) {
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(1080, now + 0.012);
        osc2.frequency.exponentialRampToValueAtTime(210, now + 0.12);
        g2.gain.setValueAtTime(0.08, now + 0.012);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
        osc2.connect(g2);
        g2.connect(this.sfxGain);
        osc2.start(now + 0.012);
        osc2.stop(now + 0.13);
      }
    } else {
      // Type 3–4 (Assault/Destroyer): Deeper twin-layered laser burst
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(tier === 3 ? 980 : 860, now);
      oscA.frequency.exponentialRampToValueAtTime(145, now + 0.15);

      oscB.type = 'square';
      oscB.frequency.setValueAtTime(tier === 3 ? 495 : 435, now);
      oscB.frequency.exponentialRampToValueAtTime(92, now + 0.16);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.16);

      gain.gain.setValueAtTime(0.17, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + 0.18);
      oscB.stop(now + 0.18);
    }
  }

  public playRocketLaunch(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // 1. Secondary whistle sweep
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(640, now);
    whistle.frequency.exponentialRampToValueAtTime(1920, now + 0.12);
    whistle.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.085, now + 0.025);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    whistle.connect(wGain);
    wGain.connect(this.sfxGain);
    whistle.start(now);
    whistle.stop(now + 0.24);

    // 2. Bandpass thruster whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(500, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.2);
    bp.Q.value = 1.9;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.13, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.23);
  }

  public playMegaCannon(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Heavy bass-boosted sub drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.26);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.29);

    // Aggressive plasma lance sweep
    const saw = ctx.createOscillator();
    const sawGain = ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(1040, now);
    saw.frequency.exponentialRampToValueAtTime(115, now + 0.22);
    sawGain.gain.setValueAtTime(0.16, now);
    sawGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    saw.connect(sawGain);
    sawGain.connect(this.sfxGain);
    saw.start(now);
    saw.stop(now + 0.24);

    // Crisp transient punch noise
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, now);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.14);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.16);
  }

  public playDroneChirp(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Rapid twin high-pitched drone laser chirps
    [0, 0.042].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 2280 : 2540, t);
      osc.frequency.exponentialRampToValueAtTime(920, t + 0.055);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  // ── ENEMY & ENVIRONMENT SFX ────────────────────────────────────────────

  public playMarchStep(stepIndex: number): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const freq = this.marchNotes[stepIndex % this.marchNotes.length];
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.07);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);

    // Sit softly beneath the cyberpunk chiptune when music is active; fuller when music is muted
    const vol = this.musicMuted ? 0.17 : 0.065;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playInvaderExplosion(_kind?: InvaderSpriteKind): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (this.enemyExplosionBuffer) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = this.enemyExplosionBuffer;
      gain.gain.setValueAtTime(0.72, now);
      src.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      return;
    }

    this.decodeEnemyExplosion(ctx);

    // Fallback: crunchy 8-bit white-noise burst with sweeping low-pass filter
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.18);
    lp.Q.value = 1.6;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.2);

    // Classic 8-bit square crunch blip
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(84, now + 0.12);
    oGain.gain.setValueAtTime(0.11, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(oGain);
    oGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playEnemyLightning(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Crackling FM-modulated sawtooth electric zap
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const outGain = ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(760, now);
    carrier.frequency.exponentialRampToValueAtTime(240, now + 0.13);

    modulator.type = 'square';
    modulator.frequency.setValueAtTime(88, now);
    modGain.gain.setValueAtTime(340, now);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.Q.value = 1.2;

    outGain.gain.setValueAtTime(0.11, now);
    outGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(bp);
    bp.connect(outGain);
    outGain.connect(this.sfxGain);

    carrier.start(now);
    modulator.start(now);
    carrier.stop(now + 0.145);
    modulator.stop(now + 0.145);
  }

  public playBunkerHit(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.07);
  }

  // ── MYSTERY UFO WARBLE & BONUS CHIME ───────────────────────────────────

  public setUfoHumActive(active: boolean): void {
    this.ufoActive = active;
    if (active && !this.sfxMuted && this.musicMode === 'PLAYING') {
      this.startUfoHum();
    } else {
      this.stopUfoHum();
    }
  }

  private startUfoHum(): void {
    if (this.sfxMuted || this.ufoOsc) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(470, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(7.2, now);
    lfoGain.gain.setValueAtTime(135, now);

    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.095, now + 0.08);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(masterGain);
    masterGain.connect(this.sfxGain);

    osc.start(now);
    lfo.start(now);

    this.ufoOsc = osc;
    this.ufoLfo = lfo;
    this.ufoGain = masterGain;
  }

  public stopUfoHum(): void {
    if (!this.ufoOsc) return;
    try {
      const ctx = this.ctx;
      const now = ctx ? ctx.currentTime : 0;
      if (this.ufoGain && ctx) {
        this.ufoGain.gain.cancelScheduledValues(now);
        this.ufoGain.gain.setTargetAtTime(0.0001, now, 0.02);
      }
      this.ufoOsc.stop(now + 0.06);
      this.ufoLfo?.stop(now + 0.06);
    } catch {
      // Oscillator already stopped
    }
    this.ufoOsc = null;
    this.ufoLfo = null;
    this.ufoGain = null;
  }

  public playUfoExplosion(): void {
    this.setUfoHumActive(false);
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Celebratory retro coin/bonus chime arpeggio
    const bonusNotes = [987.77, 1318.51, 1661.22, 1975.53]; // B5 -> E6 -> G#6 -> B6
    bonusNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.055;
      const dur = idx === bonusNotes.length - 1 ? 0.28 : 0.075;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    });

    // Crisp explosion burst underneath
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.28);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.17, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.3);
  }

  // ── UPGRADE CAPSULE DROP & PICKUP ──────────────────────────────────────

  public playCapsuleDrop(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Subtle crystalline cyan shimmer
    [1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.14);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playUpgrade(isMaxBonus = false): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (this.bonusCollectBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.bonusCollectBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.75, now);
      src.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      return;
    }

    this.decodeBonusCollect(ctx);

    // Fallback ascending cyberpunk arpeggio fanfare while buffer decodes
    const notes = isMaxBonus
      ? [659.25, 880, 1174.66, 1567.98]
      : [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.048;
      const dur = i === notes.length - 1 ? 0.26 : 0.11;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      shimmer.type = 'square';
      shimmer.frequency.setValueAtTime(freq * 2, t);

      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      const sGain = ctx.createGain();
      sGain.gain.value = 0.25;

      osc.connect(gain);
      shimmer.connect(sGain);
      sGain.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t);
      shimmer.start(t);
      osc.stop(t + dur + 0.01);
      shimmer.stop(t + dur + 0.01);
    });
  }

  // ── SHIELD HIT & PLAYER DAMAGE / DOWNGRADE ─────────────────────────────

  public playShieldHit(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Metallic energy deflection ping (inharmonic dual-tone ring)
    [1180, 1790, 2640].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + 0.24);
      gain.gain.setValueAtTime(idx === 0 ? 0.14 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.27);
    });

    // Crisp crystalline high-pass energy deflection spark
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.12, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.13);
  }

  public playShieldReady(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.15);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playDowngrade(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Sub-bass impact thud
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.3);
    subGain.gain.setValueAtTime(0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.33);

    // Downward power-down sweep
    const sweep = ctx.createOscillator();
    const swGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(640, now);
    sweep.frequency.exponentialRampToValueAtTime(110, now + 0.32);
    swGain.gain.setValueAtTime(0.14, now);
    swGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    sweep.connect(swGain);
    swGain.connect(this.sfxGain);
    sweep.start(now);
    sweep.stop(now + 0.35);
  }

  public playPlayerExplosion(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (this.playerDeathBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.playerDeathBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.8, now);
      src.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      return;
    }

    this.decodePlayerDeath(ctx);

    // Fallback heavy sub-bass explosion while buffer decodes
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.52);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.56);

    // Downward power-down sawtooth sweep
    const sweep = ctx.createOscillator();
    const swGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(420, now);
    sweep.frequency.exponentialRampToValueAtTime(48, now + 0.46);
    swGain.gain.setValueAtTime(0.15, now);
    swGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sweep.connect(swGain);
    swGain.connect(this.sfxGain);
    sweep.start(now);
    sweep.stop(now + 0.49);

    // Filtered noise explosion roar
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(85, now + 0.54);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.58);
  }

  // ── WAVE CLEAR, EXTRA LIFE & GAME OVER JINGLES ─────────────────────────

  public playWaveClear(): void {
    this.setUfoHumActive(false);
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Upbeat cyberpunk victory jingle (D major / cyber synth fanfare)
    const melody = [
      { f: 587.33, t: 0.0, d: 0.09 },
      { f: 739.99, t: 0.09, d: 0.09 },
      { f: 880.0, t: 0.18, d: 0.09 },
      { f: 1174.66, t: 0.27, d: 0.16 },
      { f: 987.77, t: 0.43, d: 0.09 },
      { f: 1174.66, t: 0.52, d: 0.36 },
    ];

    for (const note of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + note.t;
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.f, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.d);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + note.d + 0.015);
    }
  }

  public playExtraLife(): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const notes = [587.33, 783.99, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public stopGameOver(): void {
    if (this.activeGameOverSources.length === 0) return;
    const sources = this.activeGameOverSources;
    this.activeGameOverSources = [];
    for (const src of sources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
  }

  public playGameOver(): void {
    this.setUfoHumActive(false);
    this.stopGameOver();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (this.gameOver01Buffer || this.gameOver02Buffer) {
      let nextStart = now;

      if (this.gameOver01Buffer) {
        const src1 = ctx.createBufferSource();
        const gain1 = ctx.createGain();
        src1.buffer = this.gameOver01Buffer;
        gain1.gain.setValueAtTime(0.78, now);
        src1.connect(gain1);
        gain1.connect(this.sfxGain);
        src1.onended = () => {
          this.activeGameOverSources = this.activeGameOverSources.filter((s) => s !== src1);
        };
        this.activeGameOverSources.push(src1);
        src1.start(nextStart);
        nextStart += this.gameOver01Buffer.duration;
      }

      if (this.gameOver02Buffer) {
        const src2 = ctx.createBufferSource();
        const gain2 = ctx.createGain();
        src2.buffer = this.gameOver02Buffer;
        gain2.gain.setValueAtTime(0.85, nextStart);
        src2.connect(gain2);
        gain2.connect(this.sfxGain);
        src2.onended = () => {
          this.activeGameOverSources = this.activeGameOverSources.filter((s) => s !== src2);
        };
        this.activeGameOverSources.push(src2);
        src2.start(nextStart);
      }

      this.decodeGameOverSequence(ctx);
      return;
    }

    this.decodeGameOverSequence(ctx);

    // Fallback: dramatic descending cyberpunk minor synth cadence
    const cadence = [
      { f: 440.0, t: 0.0, d: 0.16 },
      { f: 415.3, t: 0.17, d: 0.16 },
      { f: 392.0, t: 0.34, d: 0.16 },
      { f: 349.23, t: 0.51, d: 0.18 },
      { f: 293.66, t: 0.7, d: 0.56 },
    ];

    for (const note of cadence) {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const start = now + note.t;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note.f, start);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(note.f * 0.5, start);

      if (note.d > 0.3) {
        osc.frequency.exponentialRampToValueAtTime(note.f * 0.91, start + note.d);
        sub.frequency.exponentialRampToValueAtTime(note.f * 0.455, start + note.d);
      }

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, start);
      lp.frequency.exponentialRampToValueAtTime(280, start + note.d);

      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.d);

      osc.connect(lp);
      sub.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(start);
      sub.start(start);
      osc.stop(start + note.d + 0.02);
      sub.stop(start + note.d + 0.02);
    }
  }

  public dispose(): void {
    this.stopMusicScheduler();
    this.setUfoHumActive(false);
    this.stopGameOver();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.musicFilter = null;
    }
  }
}
