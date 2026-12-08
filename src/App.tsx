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
import { SpaceInvadersEngine } from './game/engine';
import { SoundEngine } from './game/soundEngine';
import { HudSnapshot, SHIP_TIERS, ShipTier } from './game/types';

function formatCommaScore(val: number): string {
  const padded = String(Math.max(0, Math.min(999999, Math.floor(val)))).padStart(6, '0');
  return `${padded.slice(0, 3)},${padded.slice(3)}`;
}

const ALL_TIERS: ShipTier[] = [1, 2, 3, 4, 5];
const SPLASH_MUSIC_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Rain_on_the_Hardline_36b85310.mp3`;
const ODD_LEVEL_MUSIC_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Hard_Reset_775f953c.mp3`;
const EVEN_LEVEL_MUSIC_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Iron_Vein_81fb5bdf.mp3`;
const SPLASH_IMAGE_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_cv786lcv786lcv78_baaf59d2.jpeg`;
const GAME_OVER_IMAGE_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Screenshot_2026-12-08_220042_e2af8a68.png`;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SpaceInvadersEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const splashAudioRef = useRef<HTMLAudioElement | null>(null);
  const oddLevelAudioRef = useRef<HTMLAudioElement | null>(null);
  const evenLevelAudioRef = useRef<HTMLAudioElement | null>(null);
  const gameOverAtRef = useRef<number>(0);

  const [sfxMuted, setSfxMuted] = useState<boolean>(false);
  const [musicMuted, setMusicMuted] = useState<boolean>(false);
  const [splashAudioBlocked, setSplashAudioBlocked] = useState<boolean>(false);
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
        splashAudioRef.current?.pause();
        oddLevelAudioRef.current?.pause();
        evenLevelAudioRef.current?.pause();
      } else if (engine.getPhase() === 'TITLE' && !sound.isMusicMuted()) {
        void splashAudioRef.current?.play().catch(() => {});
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

  // Dedicated splash-screen & odd/even level MP3 players
  useEffect(() => {
    const splashAudio = new Audio(SPLASH_MUSIC_SRC);
    splashAudio.loop = true;
    splashAudio.preload = 'auto';
    splashAudio.volume = 0.65;
    splashAudioRef.current = splashAudio;

    const oddLevelAudio = new Audio(ODD_LEVEL_MUSIC_SRC);
    oddLevelAudio.loop = true;
    oddLevelAudio.preload = 'auto';
    oddLevelAudio.volume = 0.65;
    oddLevelAudioRef.current = oddLevelAudio;

    const evenLevelAudio = new Audio(EVEN_LEVEL_MUSIC_SRC);
    evenLevelAudio.loop = true;
    evenLevelAudio.preload = 'auto';
    evenLevelAudio.volume = 0.65;
    evenLevelAudioRef.current = evenLevelAudio;

    return () => {
      splashAudio.pause();
      splashAudio.src = '';
      splashAudioRef.current = null;

      oddLevelAudio.pause();
      oddLevelAudio.src = '';
      oddLevelAudioRef.current = null;

      evenLevelAudio.pause();
      evenLevelAudio.src = '';
      evenLevelAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = splashAudioRef.current;
    if (!audio) return;

    if (hud.phase === 'TITLE' && !musicMuted) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setSplashAudioBlocked(false);
          })
          .catch(() => {
            setSplashAudioBlocked(true);
          });
      }
    } else {
      audio.pause();
      if (hud.phase !== 'TITLE') {
        audio.currentTime = 0;
        setSplashAudioBlocked(false);
      }
    }
  }, [hud.phase, musicMuted]);

  useEffect(() => {
    const oddAudio = oddLevelAudioRef.current;
    const evenAudio = evenLevelAudioRef.current;
    if (!oddAudio || !evenAudio) return;

    const isOddWave = hud.wave % 2 === 1;
    const activeAudio = isOddWave ? oddAudio : evenAudio;
    const inactiveAudio = isOddWave ? evenAudio : oddAudio;

    inactiveAudio.pause();
    inactiveAudio.currentTime = 0;

    if (hud.phase === 'PLAYING' && !musicMuted) {
      void activeAudio.play().catch(() => {});
    } else if (hud.phase === 'PAUSED') {
      activeAudio.pause();
    } else {
      activeAudio.pause();
      if (hud.phase !== 'PLAYING') {
        activeAudio.currentTime = 0;
      }
    }
  }, [hud.phase, hud.wave, musicMuted]);

  const stopSplashAudio = useCallback(() => {
    const audio = splashAudioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setSplashAudioBlocked(false);
  }, []);

  const handlePlaySplashMusic = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const audio = splashAudioRef.current;
    if (!audio) return;
    audio
      .play()
      .then(() => {
        setSplashAudioBlocked(false);
      })
      .catch(() => {
        setSplashAudioBlocked(true);
      });
  }, []);

  const handleStartOrRestart = useCallback(() => {
    stopSplashAudio();
    const evenAudio = evenLevelAudioRef.current;
    if (evenAudio) {
      evenAudio.pause();
      evenAudio.currentTime = 0;
    }
    const oddAudio = oddLevelAudioRef.current;
    if (oddAudio) {
      oddAudio.currentTime = 0;
      if (!soundRef.current?.isMusicMuted()) {
        void oddAudio.play().catch(() => {});
      }
    }
    soundRef.current?.unlock();
    engineRef.current?.startNewGame();
  }, [stopSplashAudio]);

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
          handleStartOrRestart();
        }
        return;
      }

      if (phase === 'GAME_OVER') {
        if (e.code === 'Enter' && !e.repeat) {
          handleStartOrRestart();
          return;
        }
        if (e.code === 'Space' && !e.repeat && performance.now() - gameOverAtRef.current > 450) {
          handleStartOrRestart();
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
  }, [handleToggleSfx, handleToggleMusic, handleStartOrRestart]);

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

            {/* START / SPLASH SCREEN OVERLAY */}
            {hud.phase === 'TITLE' && (
              <div
                onClick={handleStartOrRestart}
                role="button"
                tabIndex={0}
                aria-label="Space Invaders Splash Screen — Press Enter or click to start"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleStartOrRestart();
                  }
                }}
                className="absolute inset-0 flex items-center justify-center overflow-hidden cursor-pointer bg-[#030712] focus-visible:outline-none"
              >
                {/* Ambient blurred backdrop fills top/bottom margins of 4:3 CRT seamlessly */}
                <img
                  src={SPLASH_IMAGE_SRC}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-40"
                />

                {/* Full uncropped Space Invaders splash screen artwork */}
                <img
                  src={SPLASH_IMAGE_SRC}
                  alt="Space Invaders — Cyberpunk Fleet Defense Splash Screen"
                  draggable={false}
                  className="relative z-10 w-full h-full object-contain select-none"
                />

                {splashAudioBlocked && !musicMuted && (
                  <button
                    type="button"
                    onClick={handlePlaySplashMusic}
                    className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-fuchsia-400/70 bg-[#050a18]/85 backdrop-blur-sm text-fuchsia-200 hover:border-fuchsia-300 hover:bg-fuchsia-950/75 font-mono-num text-[11px] font-bold tracking-wide shadow-[0_0_16px_rgba(232,121,249,0.3)] transition-colors cursor-pointer"
                  >
                    <Music className="w-3.5 h-3.5" />
                    Enable Title Music
                  </button>
                )}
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
              <div className="absolute inset-0 flex flex-col items-center justify-between bg-[#030712]/92 backdrop-blur-[2px] px-4 py-3 sm:px-6 sm:py-4 text-center overflow-hidden">
                <div className="shrink-0">
                  <h2 className="font-arcade glow-rose text-xl sm:text-3xl font-bold text-rose-500 tracking-wider">
                    GAME OVER
                  </h2>
                  {hud.isNewHighScore && hud.score > 0 && (
                    <p className="font-arcade glow-amber text-[11px] sm:text-xs text-amber-300 tracking-wider mt-1">
                      NEW HIGH SCORE
                    </p>
                  )}
                </div>

                <div className="flex-1 min-h-0 w-full flex items-center justify-center my-2 sm:my-3">
                  <img
                    src={GAME_OVER_IMAGE_SRC}
                    alt="Game Over"
                    draggable={false}
                    className="max-h-full max-w-full object-contain rounded-lg border border-rose-500/60 shadow-[0_0_24px_rgba(244,63,94,0.3)] select-none"
                  />
                </div>

                <div className="shrink-0 w-full max-w-[460px] flex flex-col items-center gap-2.5">
                  <div className="w-full grid grid-cols-3 gap-2 border-y border-slate-700/80 py-2">
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] sm:text-xs text-slate-400">Final Score</span>
                      <span className="font-mono-num font-bold text-cyan-300 text-xs sm:text-sm">
                        {formatCommaScore(hud.score)}
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] sm:text-xs text-slate-400">High Score</span>
                      <span className="font-mono-num font-bold text-amber-300 text-xs sm:text-sm">
                        {formatCommaScore(hud.highScore)}
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] sm:text-xs text-slate-400">Wave</span>
                      <span className="font-mono-num font-bold text-emerald-400 text-xs sm:text-sm">
                        {String(hud.wave).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartOrRestart}
                      className="inline-flex items-center gap-2 px-5 py-2 sm:px-6 sm:py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-arcade font-bold text-xs sm:text-sm tracking-wider hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Play Again
                    </button>
                    <span className="hidden sm:inline text-xs text-slate-400">
                      Press Enter to restart
                    </span>
                  </div>
                </div>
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
