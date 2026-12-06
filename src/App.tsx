import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SpritePreview } from './components/SpritePreview';
import { SpaceInvadersEngine } from './game/engine';
import { SoundEngine } from './game/soundEngine';
import {
  BOTTOM_ORANGE_FRAMES,
  ELITE_ARMORED_FRAMES,
  LOWER_PURPLE_FRAMES,
  MID_GREEN_FRAMES,
  SNIPER_CRIMSON_FRAMES,
  TOP_PINK_FRAMES,
} from './game/sprites';
import { HudSnapshot, SHIP_TIERS, ShipTier } from './game/types';

function formatCommaScore(val: number): string {
  const padded = String(Math.max(0, Math.min(999999, Math.floor(val)))).padStart(6, '0');
  return `${padded.slice(0, 3)},${padded.slice(3)}`;
}

const ALL_TIERS: ShipTier[] = [1, 2, 3, 4, 5];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpaceInvadersEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const gameOverAtRef = useRef<number>(0);

  const [sfxMuted, setSfxMuted] = useState<boolean>(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'TITLE',
    score: 0,
    highScore: 0,
    wave: 1,
    waveTitle: 'NEON INCURSION',
    nextWaveTitle: 'ARMORED VANGUARD',
    lives: 3,
    shipTier: 1,
    shieldReady: false,
    shieldCharge: 0,
    isNewHighScore: false,
    wavesCleared: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine();
    soundRef.current = sound;
    setSfxMuted(sound.isSfxMuted());
    setMusicMuted(sound.isMusicMuted());

    const engine = new SpaceInvadersEngine(canvas, sound, (snapshot) => {
      if (snapshot.phase === 'GAME_OVER') {
        gameOverAtRef.current = performance.now();
      }
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => {
      engine.configureCanvasResolution();
    };
    const handleVisibility = () => {
      if (document.hidden) {
        engine.clearInputs();
        engine.pauseIfPlaying();
      }
    };
    const handleWindowBlur = () => {
      engine.clearInputs();
      engine.pauseIfPlaying();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.stopLoop();
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
    };
  }, []);

  const handleStartOrRestart = useCallback(() => {
    soundRef.current?.unlock();
    engineRef.current?.startNewGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    soundRef.current?.unlock();
    engineRef.current?.togglePause();
  }, []);

  const handleToggleSfx = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.unlock();
    setSfxMuted(sound.toggleSfxMute());
  }, []);

  const handleToggleMusic = useCallback(() => {
    const sound = soundRef.current;
    if (!sound) return;
    sound.unlock();
    setMusicMuted(sound.toggleMusicMute());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const phase = engine.getPhase();

      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (e.code === 'KeyM' && !e.repeat) {
        handleToggleSfx();
        return;
      }

      if (e.code === 'KeyN' && !e.repeat) {
        handleToggleMusic();
        return;
      }

      if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        if (phase === 'PLAYING' || phase === 'PAUSED') {
          engine.togglePause();
        }
        return;
      }

      if (phase === 'TITLE') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          soundRef.current?.unlock();
          engine.startNewGame();
        }
        return;
      }

      if (phase === 'GAME_OVER') {
        if (e.code === 'Enter' && !e.repeat) {
          soundRef.current?.unlock();
          engine.startNewGame();
          return;
        }
        if (e.code === 'Space' && !e.repeat && performance.now() - gameOverAtRef.current > 450) {
          soundRef.current?.unlock();
          engine.startNewGame();
        }
        return;
      }

      if (phase === 'PLAYING') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          engine.setInput({ left: true });
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          engine.setInput({ right: true });
        } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          soundRef.current?.unlock();
          engine.setInput({ fire: true });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        engine.setInput({ left: false });
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        engine.setInput({ right: false });
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        engine.setInput({ fire: false });
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleToggleSfx, handleToggleMusic]);

  const bindTouchHold = (control: 'left' | 'right' | 'fire') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      soundRef.current?.unlock();
      engineRef.current?.setInput({ [control]: true });
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      engineRef.current?.setInput({ [control]: false });
    },
    onPointerCancel: () => {
      engineRef.current?.setInput({ [control]: false });
    },
    onLostPointerCapture: () => {
      engineRef.current?.setInput({ [control]: false });
    },
  });

  const canPause = hud.phase === 'PLAYING' || hud.phase === 'PAUSED';
  const activeTierInfo = SHIP_TIERS[hud.shipTier];

  return (
    <div className="h-dvh w-full overflow-hidden bg-[#03050b] text-slate-100 flex flex-col items-center justify-between px-3 py-2.5 sm:px-6 sm:py-3.5 select-none">
      {/* Slim Outer Arcade Bezel Controls Strip (Ship Evolution Status + Top-Right Neon Audio/Pause Toggles) */}
      <header className="w-full max-w-[860px] shrink-0 flex items-center justify-between gap-3 pb-2">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          {/* 5-Tier Ship Evolution Step Bar */}
          <div className="flex items-center gap-1" aria-label={`Ship Tier ${hud.shipTier} of 5`}>
            {ALL_TIERS.map((tierNum) => {
              const active = tierNum <= hud.shipTier;
              return (
                <span
                  key={tierNum}
                  className={`h-2 w-3.5 sm:w-5 rounded-xs transition-colors ${
                    active
                      ? tierNum === 5
                        ? 'bg-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.75)]'
                        : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.7)]'
                      : 'bg-slate-800'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 truncate">
            <span className="font-arcade text-cyan-300 whitespace-nowrap">
              TYPE {activeTierInfo.tier}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-slate-200 whitespace-nowrap">
              {activeTierInfo.name}
            </span>
            <span className="hidden md:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline text-slate-400 truncate">
              {activeTierInfo.weaponLabel}
            </span>
          </div>

          {hud.shipTier >= 3 && (
            <div className="hidden lg:flex items-center gap-1.5 text-xs whitespace-nowrap">
              <Shield
                className={`w-3.5 h-3.5 ${hud.shieldReady ? 'text-cyan-300' : 'text-slate-500'}`}
              />
              <span className={hud.shieldReady ? 'text-cyan-300 font-medium' : 'text-slate-400'}>
                {hud.shieldReady ? 'Shield Ready' : 'Recharging'}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Neon CRT Bezel Controls: Pause (P), SFX (M), Music (N) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={!canPause}
            aria-label={hud.phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
            title={hud.phase === 'PAUSED' ? 'Resume (P)' : 'Pause (P)'}
            className="h-9 sm:h-10 w-9 sm:w-10 flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/90 text-slate-200 hover:border-cyan-400/70 hover:text-cyan-300 disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 cursor-pointer"
          >
            {hud.phase === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleToggleSfx}
            aria-pressed={!sfxMuted}
            aria-label={sfxMuted ? 'Unmute sound effects (M)' : 'Mute sound effects (M)'}
            title={sfxMuted ? 'Enable SFX (M)' : 'Mute SFX (M)'}
            className={`h-9 sm:h-10 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 cursor-pointer ${
              sfxMuted
                ? 'border-slate-800 bg-slate-950/90 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                : 'border-cyan-400/60 bg-cyan-950/35 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.18)] hover:border-cyan-300'
            }`}
          >
            {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="font-mono-num text-[11px] font-bold tracking-wide">SFX</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMusic}
            aria-pressed={!musicMuted}
            aria-label={musicMuted ? 'Unmute music (N)' : 'Mute music (N)'}
            title={musicMuted ? 'Enable Music (N)' : 'Mute Music (N)'}
            className={`h-9 sm:h-10 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fuchsia-400 cursor-pointer ${
              musicMuted
                ? 'border-slate-800 bg-slate-950/90 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                : 'border-fuchsia-400/60 bg-fuchsia-950/35 text-fuchsia-300 shadow-[0_0_12px_rgba(232,121,249,0.2)] hover:border-fuchsia-300'
            }`}
          >
            <Music className={`w-4 h-4 ${musicMuted ? 'opacity-50' : ''}`} />
            <span className="font-mono-num text-[11px] font-bold tracking-wide">
              {musicMuted ? 'OFF' : 'MUS'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Centered Rounded CRT Arcade Cabinet Viewport */}
      <main className="arcade-viewport-host flex-1 min-h-0 w-full flex items-center justify-center my-1">
        <div className="arcade-crt-bezel crt-cabinet-housing relative rounded-[26px] sm:rounded-[34px] p-2 sm:p-3 bg-gradient-to-b from-slate-800/90 via-slate-950 to-black border border-slate-700/80">
          <div className="relative w-full h-full rounded-[20px] sm:rounded-[26px] overflow-hidden bg-[#030712] border border-cyan-500/20">
            <canvas
              ref={canvasRef}
              className="block w-full h-full"
              aria-label="Space Invaders cyberpunk CRT arcade game screen"
            />

            {/* Subtle CRT scanline + curved glass inner vignette */}
            <div className="pointer-events-none absolute inset-0 crt-scanlines crt-vignette rounded-[20px] sm:rounded-[26px]" />

            {/* START / TITLE OVERLAY */}
            {hud.phase === 'TITLE' && (
              <div
                onClick={handleStartOrRestart}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleStartOrRestart();
                  }
                }}
                className="absolute inset-0 flex flex-col items-center justify-center px-4 sm:px-6 text-center cursor-pointer bg-[#030712]/62 focus-visible:outline-none"
              >
                <h1 className="font-arcade glow-cyan text-2xl sm:text-5xl font-bold tracking-wider text-cyan-300 mt-5 sm:mt-6 mb-1.5">
                  SPACE INVADERS
                </h1>

                <p className="text-[11px] sm:text-sm text-fuchsia-200/90 mb-4 sm:mb-6">
                  Cyberpunk &lsquo;22&rsquo; Fleet Defense · 5-Tier Ship Evolution
                </p>

                {/* Alien Squadron & Elite Point Table */}
                <div className="w-full max-w-[290px] sm:max-w-[360px] border-y border-cyan-500/25 py-2.5 sm:py-3.5 mb-4 sm:mb-6 space-y-1.5 sm:space-y-2 bg-[#040a18]/60">
                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview
                        matrix={ELITE_ARMORED_FRAMES[0]}
                        color="#6cf9ff"
                        pixelSize={1.9}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-cyan-300 tracking-wide">
                      = 60 PTS · ARMORED ELITE (10 HP)
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview
                        matrix={SNIPER_CRIMSON_FRAMES[0]}
                        color="#ff3878"
                        pixelSize={1.95}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-rose-400 tracking-wide">
                      = 50 PTS · FORKED SNIPER (4 HP)
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview matrix={TOP_PINK_FRAMES[0]} color="#ff4cb2" pixelSize={1.95} />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-pink-400 tracking-wide">
                      = 30 PTS · PINK SQUADRON (3 HP)
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview matrix={MID_GREEN_FRAMES[0]} color="#3bff9c" pixelSize={1.95} />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-emerald-300 tracking-wide">
                      = 20 PTS · NEON RAIDER (3 HP)
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview
                        matrix={LOWER_PURPLE_FRAMES[0]}
                        color="#b36bff"
                        pixelSize={1.95}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-purple-300 tracking-wide">
                      = 15 PTS · VOID DRONE (2 HP)
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-3">
                    <div className="w-10 flex justify-center">
                      <SpritePreview
                        matrix={BOTTOM_ORANGE_FRAMES[0]}
                        color="#ff9947"
                        pixelSize={1.9}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-amber-300 tracking-wide">
                      = 10 PTS · VANGUARD (1 HP)
                    </span>
                  </div>
                </div>

                <div className="font-arcade glow-cyan text-xs sm:text-base font-bold tracking-wider text-cyan-200 animate-arcade-blink px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg border border-cyan-400/60 bg-cyan-950/45">
                  PRESS ENTER OR CLICK TO START
                </div>

                <p className="hidden sm:block mt-3.5 text-xs text-slate-300 max-w-[430px]">
                  Every wave escalates in speed and deploys new alien formations. Catch{' '}
                  <span className="font-arcade text-cyan-300">UPG</span> capsules to evolve your
                  ship.
                </p>
              </div>
            )}

            {/* WAVE CLEAR BANNER */}
            {hud.phase === 'WAVE_CLEAR' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#030712]/50 px-6 text-center">
                <div className="font-arcade glow-cyan text-xl sm:text-4xl font-bold text-cyan-300 tracking-wider mb-2">
                  WAVE {String(hud.wave).padStart(2, '0')} CLEARED
                </div>
                <p className="font-arcade text-xs sm:text-sm text-fuchsia-300 tracking-wider mb-1">
                  NEXT: WAVE {String(hud.wave + 1).padStart(2, '0')} · {hud.nextWaveTitle}
                </p>
                <p className="font-mono-num text-[11px] sm:text-xs text-slate-300">
                  Increased Speed · New Alien Formation
                </p>
              </div>
            )}

            {/* PAUSED OVERLAY */}
            {hud.phase === 'PAUSED' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#030712]/80 backdrop-blur-[2px] px-6 text-center">
                <h2 className="font-arcade glow-cyan text-2xl sm:text-4xl font-bold text-cyan-300 tracking-wider mb-2">
                  PAUSED
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mb-6">
                  Press P or Esc to resume mission
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-semibold text-sm hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={handleStartOrRestart}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-600 bg-slate-900 text-slate-100 font-semibold text-sm hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Restart
                  </button>
                </div>
              </div>
            )}

            {/* GAME OVER OVERLAY */}
            {hud.phase === 'GAME_OVER' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#030712]/84 backdrop-blur-[2px] px-6 text-center">
                <h2 className="font-arcade glow-rose text-2xl sm:text-5xl font-bold text-rose-500 tracking-wider mb-2 sm:mb-3">
                  GAME OVER
                </h2>

                {hud.isNewHighScore && hud.score > 0 && (
                  <p className="font-arcade glow-amber text-xs sm:text-sm text-amber-300 tracking-wider mb-3">
                    NEW HIGH SCORE
                  </p>
                )}

                <div className="w-full max-w-[260px] sm:max-w-[290px] border-y border-slate-700/80 py-3 sm:py-4 my-2 space-y-2">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-slate-400">Final Score</span>
                    <span className="font-mono-num font-bold text-cyan-300 text-sm sm:text-base">
                      {formatCommaScore(hud.score)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-slate-400">High Score</span>
                    <span className="font-mono-num font-bold text-amber-300 text-sm sm:text-base">
                      {formatCommaScore(hud.highScore)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-slate-400">Wave Reached</span>
                    <span className="font-mono-num font-bold text-emerald-400 text-sm sm:text-base">
                      {String(hud.wave).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartOrRestart}
                  className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 sm:py-3 rounded-lg bg-cyan-400 text-slate-950 font-arcade font-bold text-xs sm:text-sm tracking-wider hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>

                <p className="hidden sm:block mt-3 text-xs text-slate-400">
                  Press Enter to restart immediately
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Controls: Desktop Legend & Mobile Touch Deck */}
      <footer className="w-full max-w-[860px] shrink-0 pt-1">
        <div className="hidden md:flex items-center justify-center gap-3 text-xs text-slate-400 py-0.5">
          <span>
            <strong className="font-mono-num text-slate-200">← →</strong> /{' '}
            <strong className="font-mono-num text-slate-200">A D</strong> Move
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono-num text-slate-200">Space</strong> Fire
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono-num text-slate-200">P / Esc</strong> Pause
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono-num text-slate-200">M</strong> SFX
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono-num text-slate-200">N</strong> Music
          </span>
        </div>

        {/* Mobile / Tablet On-Screen Touch Controls */}
        <div className="flex md:hidden items-center justify-between gap-4 pt-1 pb-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Move Left"
              {...bindTouchHold('left')}
              className="h-14 w-16 rounded-xl border border-slate-700 bg-slate-900/95 active:bg-cyan-500/25 active:border-cyan-400 text-slate-100 flex items-center justify-center touch-none cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              {...bindTouchHold('right')}
              className="h-14 w-16 rounded-xl border border-slate-700 bg-slate-900/95 active:bg-cyan-500/25 active:border-cyan-400 text-slate-100 flex items-center justify-center touch-none cursor-pointer"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            aria-label="Fire Laser"
            {...bindTouchHold('fire')}
            className="h-14 px-7 rounded-xl border border-cyan-400/70 bg-cyan-500/20 active:bg-cyan-400/40 text-cyan-200 font-arcade text-sm font-bold tracking-wider flex items-center gap-2 touch-none cursor-pointer"
          >
            <Crosshair className="w-5 h-5" />
            FIRE
          </button>
        </div>
      </footer>
    </div>
  );
}
