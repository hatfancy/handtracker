import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Sliders } from 'lucide-react';
import {
  CHALLENGE_ROUND_SECONDS,
  GESTURE_MAP,
  GameMode,
  GestureDefinition,
  GestureId,
  TriggeredGestureEvent,
} from '../types/gestures';

interface GestureStageDisplayProps {
  activeEvent: TriggeredGestureEvent | null;
  liveGesture: GestureId | null;
  livePointingAngleDeg: number | null;
  handsCount: number;
  stopHoldProgress: number;
  cameraStatus: 'idle' | 'loading' | 'ready' | 'error';
  isPaused: boolean;
  isGameOver: boolean;
  gameMode: GameMode;
  round: number;
  score: number;
  bestScore: number;
  targetGesture: GestureDefinition | null;
  timeLeftMs: number;
  onPlayAgain: () => void;
  onOpenCalibrate: () => void;
}

function getDirectionLabel(angleDeg: number): string {
  const normalized = ((angleDeg % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'Right';
  if (normalized < 67.5) return 'Down-Right';
  if (normalized < 112.5) return 'Down';
  if (normalized < 157.5) return 'Down-Left';
  if (normalized < 202.5) return 'Left';
  if (normalized < 247.5) return 'Up-Left';
  if (normalized < 292.5) return 'Up';
  return 'Up-Right';
}

function StopOctagonVisual() {
  return (
    <div className="animate-stop-pulse relative flex items-center justify-center">
      <svg viewBox="0 0 140 140" className="h-36 w-36 drop-shadow-[0_12px_32px_rgba(239,68,68,0.5)]">
        <polygon
          points="42,8 98,8 132,42 132,98 98,132 42,132 8,98 8,42"
          fill="#DC2626"
          stroke="#FFFFFF"
          strokeWidth="6"
        />
        <text
          x="70"
          y="78"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="30"
          fontWeight="800"
          fontFamily="Bricolage Grotesque, sans-serif"
          letterSpacing="2"
        >
          STOP
        </text>
      </svg>
    </div>
  );
}

function ClapHandsVisual() {
  return (
    <div className="relative flex h-36 w-64 items-center justify-center">
      <motion.span
        initial={{ x: -85, rotate: -22, scale: 0.8 }}
        animate={{ x: [-85, -10, -20], rotate: [-22, 6, -4], scale: [0.85, 1.15, 1] }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="select-none text-7xl sm:text-8xl"
        aria-hidden="true"
      >
        🤚
      </motion.span>
      <motion.span
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.5, 0.9], opacity: [0, 1, 0] }}
        transition={{ duration: 0.45, delay: 0.1 }}
        className="absolute select-none text-5xl"
        aria-hidden="true"
      >
        💥
      </motion.span>
      <motion.span
        initial={{ x: 85, rotate: 22, scale: 0.8 }}
        animate={{ x: [85, 10, 20], rotate: [22, -6, 4], scale: [0.85, 1.15, 1] }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="select-none text-7xl sm:text-8xl"
        aria-hidden="true"
      >
        ✋
      </motion.span>
    </div>
  );
}

function PointingVisual({ angleDeg }: { angleDeg: number }) {
  const dirLabel = getDirectionLabel(angleDeg);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-36 w-52 items-center justify-center">
        <span className="select-none text-7xl sm:text-8xl" aria-hidden="true">
          👉
        </span>
        <div
          className="absolute inset-0 flex items-center justify-center transition-transform duration-75"
          style={{ transform: `rotate(${angleDeg}deg)` }}
        >
          <div className="translate-x-24">
            <svg width="56" height="36" viewBox="0 0 56 36" fill="none">
              <path
                d="M4 18H48M48 18L34 6M48 18L34 30"
                stroke="#22D3EE"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
      <span className="font-mono-num text-sm font-medium tracking-wide text-cyan-300">
        Aiming {dirLabel} ({Math.round(angleDeg)}°)
      </span>
    </div>
  );
}

function HeartHandsVisual() {
  return (
    <motion.div
      initial={{ y: 30, scale: 0.6 }}
      animate={{
        y: [30, -14, -4],
        x: [0, -24, 24, 0],
        scale: [0.6, 1.18, 1.05],
      }}
      transition={{ duration: 1.4, ease: 'easeInOut' }}
      className="relative flex items-center justify-center"
    >
      <svg viewBox="0 0 120 110" className="h-36 w-36 drop-shadow-[0_12px_32px_rgba(251,113,133,0.55)]">
        <path
          d="M60 98 C60 98 10 68 10 34 C10 16 24 6 39 6 C49 6 57 12 60 20 C63 12 71 6 81 6 C96 6 110 16 110 34 C110 68 60 98 60 98 Z"
          fill="#FB7185"
          stroke="#FFE4E6"
          strokeWidth="4"
        />
      </svg>
      <span className="absolute text-5xl" aria-hidden="true">
        🫶
      </span>
    </motion.div>
  );
}

function RockOnVisual() {
  return (
    <div className="relative flex items-center justify-center">
      {/* Concert spotlight beams */}
      <motion.div
        initial={{ opacity: 0, rotate: -18 }}
        animate={{ opacity: [0, 0.55, 0.35], rotate: [-18, 12, -8] }}
        transition={{ duration: 0.9, repeat: Infinity, repeatType: 'reverse' }}
        className="pointer-events-none absolute -top-24 h-56 w-28 bg-gradient-to-b from-fuchsia-400/40 to-transparent blur-sm"
        style={{ clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)' }}
      />
      <motion.span
        animate={{ rotate: [-6, 6, -6], scale: [1, 1.08, 1] }}
        transition={{ duration: 0.45, repeat: 2 }}
        className="relative select-none text-8xl drop-shadow-[0_10px_28px_rgba(232,121,249,0.5)]"
        aria-hidden="true"
      >
        🤘
      </motion.span>
    </div>
  );
}

export function GestureStageDisplay({
  activeEvent,
  liveGesture,
  livePointingAngleDeg,
  handsCount,
  stopHoldProgress,
  cameraStatus,
  isPaused,
  isGameOver,
  gameMode,
  round,
  score,
  bestScore,
  targetGesture,
  timeLeftMs,
  onPlayAgain,
  onOpenCalibrate,
}: GestureStageDisplayProps) {
  const effectiveAngle =
    liveGesture === 'pointing' && livePointingAngleDeg !== null
      ? livePointingAngleDeg
      : activeEvent?.pointingAngleDeg ?? 0;

  const secondsLeft = Math.max(0, timeLeftMs / 1000);
  const timerPercent = Math.max(
    0,
    Math.min(100, (timeLeftMs / (CHALLENGE_ROUND_SECONDS * 1000)) * 100)
  );
  const isUrgent = secondsLeft <= 3.5;
  const liveDetectedDef = liveGesture ? GESTURE_MAP[liveGesture] : null;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center">
      {/* Screen flash overlay for impactful gestures */}
      <AnimatePresence>
        {activeEvent &&
          (activeEvent.gesture.id === 'clap' ||
            activeEvent.gesture.id === 'double_thumbs_up' ||
            activeEvent.gesture.id === 'heart_hands' ||
            activeEvent.gesture.id === 'stop' ||
            activeEvent.gesture.id === 'fist' ||
            activeEvent.gesture.id === 'rock_on' ||
            activeEvent.gesture.id === 'fist_bump' ||
            activeEvent.gesture.id === 'double_peace' ||
            activeEvent.gesture.id === 'double_rock' ||
            activeEvent.gesture.id === 'double_ok' ||
            activeEvent.gesture.id === 'vulcan' ||
            activeEvent.gesture.id === 'finger_gun') && (
            <motion.div
              key={`flash-${activeEvent.uid}`}
              initial={{ opacity: 0.36 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 rounded-2xl"
              style={{
                background: `radial-gradient(circle at center, ${activeEvent.gesture.glowColor}, transparent 70%)`,
              }}
            />
          )}
      </AnimatePresence>

      {/* Main animated gesture center */}
      <div className="relative z-10 flex min-h-[280px] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {isGameOver ? (
            <motion.div
              key="game-over-state"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="flex w-full max-w-lg flex-col items-center gap-6"
            >
              <div className="flex flex-col items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-rose-400">
                  Time Up · Eliminated
                </p>
                <h2 className="font-display text-5xl font-extrabold tracking-tight text-white sm:text-6xl">
                  YOU&apos;RE OUT!
                </h2>
                {targetGesture && (
                  <p className="text-sm text-slate-300">
                    Missed gesture:{' '}
                    <span className="font-semibold text-white">
                      {targetGesture.emoji} {targetGesture.name}
                    </span>
                  </p>
                )}
              </div>

              {/* Clean 3-stat summary */}
              <div className="grid w-full grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#0B1020]/70 py-4">
                <div className="flex flex-col items-center gap-1 px-3">
                  <span className="text-xs text-slate-400">Final Score</span>
                  <span className="font-mono-num text-2xl font-bold text-amber-400">
                    {score.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 px-3">
                  <span className="text-xs text-slate-400">Cleared</span>
                  <span className="font-mono-num text-2xl font-bold text-sky-400">
                    {Math.max(0, round - 1)}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 px-3">
                  <span className="text-xs text-slate-400">Best Score</span>
                  <span className="font-mono-num text-2xl font-bold text-emerald-400">
                    {bestScore.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-xl bg-amber-500 px-7 py-3 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.02] hover:bg-amber-400 active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCalibrate}
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0B1020]/70 px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                >
                  <Sliders className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span>Practice Moves</span>
                </button>
              </div>
            </motion.div>
          ) : isPaused ? (
            <motion.div
              key="paused-state"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col items-center gap-3"
            >
              <p className="font-display text-4xl font-extrabold tracking-tight text-slate-100 sm:text-5xl">
                Game Paused
              </p>
              <p className="max-w-md text-sm text-slate-400">
                Press Resume when you are ready to continue performing gestures.
              </p>
            </motion.div>
          ) : activeEvent ? (
            <motion.div
              key={`gesture-${activeEvent.uid}`}
              initial={{ opacity: 0, scale: 0.55, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="flex flex-col items-center gap-4"
            >
              {/* Unique center visual per gesture */}
              {activeEvent.gesture.id === 'clap' && <ClapHandsVisual />}

              {activeEvent.gesture.id === 'stop' && <StopOctagonVisual />}

              {activeEvent.gesture.id === 'pointing' && (
                <PointingVisual angleDeg={effectiveAngle} />
              )}

              {activeEvent.gesture.id === 'heart_hands' && <HeartHandsVisual />}

              {activeEvent.gesture.id === 'rock_on' && <RockOnVisual />}

              {activeEvent.gesture.id === 'open_palm' && (
                <span
                  className="animate-wave-hand select-none text-8xl sm:text-9xl"
                  aria-hidden="true"
                >
                  👋
                </span>
              )}

              {activeEvent.gesture.id === 'fist' && (
                <motion.span
                  initial={{ scale: 2.1 }}
                  animate={{ scale: [2.1, 0.92, 1.04, 1] }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="select-none text-8xl sm:text-9xl drop-shadow-[0_12px_30px_rgba(249,115,22,0.55)]"
                  aria-hidden="true"
                >
                  ✊
                </motion.span>
              )}

              {activeEvent.gesture.id === 'peace' && (
                <motion.span
                  animate={{ rotate: [-8, 8, -4, 0], y: [0, -10, 0] }}
                  transition={{ duration: 0.55 }}
                  className="select-none text-8xl sm:text-9xl drop-shadow-[0_12px_30px_rgba(167,139,250,0.45)]"
                  aria-hidden="true"
                >
                  ✌️
                </motion.span>
              )}

              {activeEvent.gesture.id === 'thumbs_up' && (
                <motion.span
                  initial={{ y: 28, rotate: -14 }}
                  animate={{ y: [28, -8, 0], rotate: [-14, 6, 0] }}
                  transition={{ type: 'spring', stiffness: 360, damping: 16 }}
                  className="select-none text-8xl sm:text-9xl drop-shadow-[0_12px_28px_rgba(16,185,129,0.45)]"
                  aria-hidden="true"
                >
                  👍
                </motion.span>
              )}

              {activeEvent.gesture.id === 'thumbs_down' && (
                <motion.span
                  initial={{ y: -24 }}
                  animate={{ y: [-24, 10, 0], rotate: [0, -10, 8, 0] }}
                  transition={{ duration: 0.45 }}
                  className="select-none text-8xl sm:text-9xl drop-shadow-[0_12px_28px_rgba(244,63,94,0.45)]"
                  aria-hidden="true"
                >
                  👎
                </motion.span>
              )}

              {activeEvent.gesture.id === 'ok' && (
                <motion.div
                  initial={{ scale: 0.7 }}
                  animate={{ scale: [0.7, 1.12, 1] }}
                  transition={{ duration: 0.4 }}
                  className="relative flex items-center justify-center"
                >
                  <span className="select-none text-8xl sm:text-9xl" aria-hidden="true">
                    👌
                  </span>
                </motion.div>
              )}

              {activeEvent.gesture.id === 'pinch' && (
                <motion.span
                  animate={{ scale: [1.25, 0.78, 1.06, 1] }}
                  transition={{ duration: 0.38 }}
                  className="select-none text-8xl sm:text-9xl"
                  aria-hidden="true"
                >
                  🤏
                </motion.span>
              )}

              {activeEvent.gesture.id === 'double_thumbs_up' && (
                <div className="flex items-center gap-4">
                  <motion.span
                    initial={{ x: -30, rotate: -15 }}
                    animate={{ x: 0, rotate: 0 }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    👍
                  </motion.span>
                  <motion.span
                    initial={{ scale: 0.4 }}
                    animate={{ scale: [0.4, 1.3, 1] }}
                    transition={{ duration: 0.45 }}
                    className="select-none text-8xl sm:text-9xl"
                    aria-hidden="true"
                  >
                    🎉
                  </motion.span>
                  <motion.span
                    initial={{ x: 30, rotate: 15 }}
                    animate={{ x: 0, rotate: 0 }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    👍
                  </motion.span>
                </div>
              )}

              {activeEvent.gesture.id === 'fist_bump' && (
                <div className="relative flex h-36 w-64 items-center justify-center">
                  <motion.span
                    initial={{ x: -80 }}
                    animate={{ x: [-80, -8, -14] }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    🤜
                  </motion.span>
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 1.5, 0.9], opacity: [0, 1, 0] }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                    className="absolute select-none text-5xl"
                    aria-hidden="true"
                  >
                    💥
                  </motion.span>
                  <motion.span
                    initial={{ x: 80 }}
                    animate={{ x: [80, 8, 14] }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    🤛
                  </motion.span>
                </div>
              )}

              {(activeEvent.gesture.id === 'double_peace' ||
                activeEvent.gesture.id === 'double_rock' ||
                activeEvent.gesture.id === 'double_ok' ||
                activeEvent.gesture.id === 'double_pointing') && (
                <div className="flex items-center gap-6">
                  <motion.span
                    initial={{ x: -24, scale: 0.7, rotate: -12 }}
                    animate={{ x: 0, scale: [0.7, 1.15, 1], rotate: 0 }}
                    transition={{ duration: 0.4 }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    {activeEvent.gesture.emoji}
                  </motion.span>
                  <motion.span
                    initial={{ x: 24, scale: 0.7, rotate: 12 }}
                    animate={{ x: 0, scale: [0.7, 1.15, 1], rotate: 0 }}
                    transition={{ duration: 0.4 }}
                    className="select-none text-7xl sm:text-8xl"
                    aria-hidden="true"
                  >
                    {activeEvent.gesture.id === 'double_pointing' ? '👈' : activeEvent.gesture.emoji}
                  </motion.span>
                </div>
              )}

              {(activeEvent.gesture.id === 'vulcan' ||
                activeEvent.gesture.id === 'ily' ||
                activeEvent.gesture.id === 'call_me' ||
                activeEvent.gesture.id === 'finger_gun' ||
                activeEvent.gesture.id === 'crossed_fingers' ||
                activeEvent.gesture.id === 'three_fingers' ||
                activeEvent.gesture.id === 'four_fingers') && (
                <motion.span
                  initial={{ scale: 0.6, rotate: -10 }}
                  animate={{ scale: [0.6, 1.16, 1], rotate: [-10, 6, 0] }}
                  transition={{ duration: 0.42 }}
                  className="select-none text-8xl sm:text-9xl"
                  aria-hidden="true"
                >
                  {activeEvent.gesture.emoji}
                </motion.span>
              )}

              {/* Callout Headline + Points Pop */}
              <div className="flex flex-col items-center gap-1.5">
                <h2
                  className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl"
                  style={{ color: activeEvent.gesture.accentColor }}
                >
                  {activeEvent.gesture.callout}
                </h2>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="font-medium">{activeEvent.gesture.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num font-bold text-amber-300">
                    +{activeEvent.pointsAwarded} pts
                  </span>
                </div>
              </div>
            </motion.div>
          ) : gameMode === 'challenge' && targetGesture ? (
            <motion.div
              key={`target-${round}-${targetGesture.id}`}
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full max-w-md flex-col items-center gap-5"
            >
              {/* Round & Difficulty Metadata (unboxed) */}
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <span className="font-mono-num font-bold text-sky-400">Round {round}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>
                  {targetGesture.handsRequired === 2 ? '2-Hand Combo' : '1-Hand Move'}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span
                  className={
                    targetGesture.difficulty === 'hard' ? 'text-amber-400' : 'text-emerald-400'
                  }
                >
                  {targetGesture.difficulty === 'hard' ? 'Hard Gesture' : 'Warm-Up'}
                </span>
              </div>

              {/* Target Visual & Prompt */}
              <div className="flex flex-col items-center gap-2">
                <span className="select-none text-7xl sm:text-8xl" aria-hidden="true">
                  {targetGesture.emoji}
                </span>
                <h2
                  className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl"
                  style={{ color: targetGesture.accentColor }}
                >
                  {targetGesture.name}
                </h2>
                <p className="max-w-sm text-sm text-slate-300">{targetGesture.tip}</p>
              </div>

              {/* 10-Second Countdown Bar */}
              <div className="w-full max-w-xs space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-400">Time remaining</span>
                  <span
                    className={`font-mono-num text-2xl font-bold ${
                      isUrgent ? 'text-rose-400' : 'text-white'
                    }`}
                  >
                    {secondsLeft.toFixed(1)}s
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-[width] duration-75 ${
                      isUrgent
                        ? 'bg-rose-500'
                        : secondsLeft <= 6
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                    }`}
                    style={{ width: `${timerPercent}%` }}
                  />
                </div>
              </div>

              {/* Helpful live mismatch / hand status cue */}
              <p className="min-h-[20px] text-xs text-slate-400">
                {cameraStatus === 'loading'
                  ? 'Loading webcam & hand tracker...'
                  : handsCount === 0
                  ? 'No hands in view — raise your hands in front of the camera!'
                  : liveDetectedDef && liveDetectedDef.id !== targetGesture.id
                  ? `Seeing ${liveDetectedDef.name} — switch to ${targetGesture.name}`
                  : targetGesture.handsRequired === 2 && handsCount < 2
                  ? 'Show BOTH hands in frame for this move'
                  : 'Perform the gesture clearly to lock it in'}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="waiting-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <span className="text-6xl select-none" aria-hidden="true">
                {handsCount > 0 ? '🙌' : '📷'}
              </span>
              <h2 className="font-display text-2xl font-bold text-slate-100 sm:text-3xl">
                {cameraStatus === 'loading'
                  ? 'Loading Hand Tracker...'
                  : handsCount === 0
                  ? 'Show Your Hands to Play'
                  : 'Hold a Gesture Clearly'}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-slate-400">
                {cameraStatus === 'loading'
                  ? 'Preparing the real-time MediaPipe Hand Landmarker model in your browser.'
                  : handsCount === 0
                  ? 'No hands detected right now. Center one or both hands in front of your webcam with good lighting.'
                  : 'Try waving an open palm, giving a thumbs up, flashing peace, or clapping both hands together.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Hold-for-STOP progress indicator when holding an open palm steady */}
      {stopHoldProgress > 0.08 && stopHoldProgress < 1 && !isPaused && !isGameOver && (
        <div className="mt-4 flex w-56 flex-col items-center gap-1.5">
          <div className="flex w-full justify-between text-xs text-slate-300">
            <span>Hold steady for STOP</span>
            <span className="font-mono-num">{Math.round(stopHoldProgress * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-red-500 transition-[width] duration-75"
              style={{ width: `${Math.round(stopHoldProgress * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
