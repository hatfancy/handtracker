import { RefObject, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Hand,
  Play,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  CalibrationSettings,
  GESTURE_CATALOG,
  GESTURE_MAP,
  GestureId,
  SensitivityPreset,
} from '../types/gestures';

interface CalibrationLearnViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: 'idle' | 'loading' | 'ready' | 'error';
  cameraError: string | null;
  handsCount: number;
  avgPalmSize: number;
  currentGesture: GestureId | null;
  stopHoldProgress: number;
  livePointingAngle: number | null;
  calibration: CalibrationSettings;
  learnedGestures: Partial<Record<GestureId, boolean>>;
  onChangeCalibration: (next: CalibrationSettings) => void;
  onRetryCamera: () => void;
  onBackToMenu: () => void;
  onStartGame: () => void;
}

function getDistanceFeedback(avgPalmSize: number, handsCount: number): {
  label: string;
  tone: 'neutral' | 'warn' | 'good';
  hint: string;
} {
  if (handsCount === 0 || avgPalmSize === 0) {
    return {
      label: 'Waiting for hands',
      tone: 'neutral',
      hint: 'Hold one or both hands inside the frame.',
    };
  }
  if (avgPalmSize < 0.085) {
    return {
      label: 'Too far away',
      tone: 'warn',
      hint: 'Move your hands closer to the webcam.',
    };
  }
  if (avgPalmSize > 0.28) {
    return {
      label: 'Too close',
      tone: 'warn',
      hint: 'Move your hands slightly back so fingers stay visible.',
    };
  }
  return {
    label: 'Ideal distance',
    tone: 'good',
    hint: 'Great framing! Your fingers and palm are clearly readable.',
  };
}

export function CalibrationLearnView({
  videoRef,
  overlayCanvasRef,
  cameraStatus,
  cameraError,
  handsCount,
  avgPalmSize,
  currentGesture,
  stopHoldProgress,
  livePointingAngle,
  calibration,
  learnedGestures,
  onChangeCalibration,
  onRetryCamera,
  onBackToMenu,
  onStartGame,
}: CalibrationLearnViewProps) {
  const [activeTab, setActiveTab] = useState<'calibrate' | 'learn'>('calibrate');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [sawOneHand, setSawOneHand] = useState(false);
  const [sawTwoHands, setSawTwoHands] = useState(false);

  const selectedGesture = GESTURE_CATALOG[selectedIndex];
  const learnedCount = GESTURE_CATALOG.filter((g) => Boolean(learnedGestures[g.id])).length;
  const isTargetMatched = currentGesture === selectedGesture.id;
  const isTargetLearned = Boolean(learnedGestures[selectedGesture.id]);
  const distanceInfo = getDistanceFeedback(avgPalmSize, handsCount);
  const currentDetectedDef = currentGesture ? GESTURE_MAP[currentGesture] : null;

  useEffect(() => {
    if (handsCount >= 1) setSawOneHand(true);
    if (handsCount >= 2) {
      setSawTwoHands(true);
      if (
        avgPalmSize >= 0.08 &&
        avgPalmSize <= 0.3 &&
        calibration.calibratedPalmSize === null
      ) {
        onChangeCalibration({
          ...calibration,
          calibratedPalmSize: Number(avgPalmSize.toFixed(3)),
        });
      }
    }
  }, [handsCount, avgPalmSize, calibration, onChangeCalibration]);

  const handleCaptureFraming = () => {
    if (avgPalmSize > 0.04) {
      onChangeCalibration({
        ...calibration,
        calibratedPalmSize: Number(avgPalmSize.toFixed(3)),
      });
    }
  };

  const handleSelectSensitivity = (preset: SensitivityPreset) => {
    onChangeCalibration({
      ...calibration,
      sensitivity: preset,
    });
  };

  const handlePrevGesture = () => {
    setSelectedIndex((idx) => (idx - 1 + GESTURE_CATALOG.length) % GESTURE_CATALOG.length);
  };

  const handleNextGesture = () => {
    setSelectedIndex((idx) => (idx + 1) % GESTURE_CATALOG.length);
  };

  const isCalibrationReady =
    cameraStatus === 'ready' && sawOneHand && distanceInfo.tone === 'good';

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
      {/* Studio Sub-Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#141B30] px-5 py-3.5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>

          <div>
            <h1 className="font-display text-lg font-bold text-white sm:text-xl">
              Calibrate &amp; Learn Gestures
            </h1>
            <p className="text-xs text-slate-400">
              Test your webcam framing and practice all {GESTURE_CATALOG.length} moves before starting.
            </p>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex items-center gap-1 rounded-xl bg-[#0B1020] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('calibrate')}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'calibrate'
                ? 'bg-[#1F2A48] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1. Calibrate Camera
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('learn')}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'learn'
                ? 'bg-[#1F2A48] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Practice Moves ({learnedCount}/{GESTURE_CATALOG.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onStartGame}
          className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>Start Game</span>
        </button>
      </div>

      {/* 2-Column Interactive Studio */}
      <div className="grid flex-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Live Camera Preview & Real-Time Recognition Feedback */}
        <section
          aria-label="Calibration webcam preview"
          className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141B30] lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Camera className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>Live Camera Check</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Hand
                  className={`h-3.5 w-3.5 ${
                    handsCount === 2
                      ? 'text-emerald-400'
                      : handsCount === 1
                      ? 'text-sky-400'
                      : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono-num">{handsCount} / 2 Hands</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span
                className={
                  distanceInfo.tone === 'good'
                    ? 'font-medium text-emerald-400'
                    : distanceInfo.tone === 'warn'
                    ? 'font-medium text-amber-400'
                    : 'text-slate-400'
                }
              >
                {distanceInfo.label}
              </span>
            </div>
          </div>

          <div className="relative flex-1 bg-[#090D1A] min-h-[340px]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full -scale-x-100 object-cover"
            />
            <canvas
              ref={overlayCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover"
            />

            {/* Framing Guide Box during calibration */}
            {activeTab === 'calibrate' && cameraStatus === 'ready' && (
              <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-dashed border-sky-400/35">
                <span className="absolute -top-3 left-4 bg-[#090D1A]/85 px-2 text-[11px] font-medium text-sky-300">
                  Ideal Hand Zone
                </span>
              </div>
            )}

            {/* Practice Mode Live Target Feedback Overlay */}
            {activeTab === 'learn' && cameraStatus === 'ready' && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1020]/85 px-4 py-3 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <span className="text-2xl select-none" aria-hidden="true">
                    {selectedGesture.emoji}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Try: {selectedGesture.name}
                    </p>
                    <p className="text-xs text-slate-300">
                      {isTargetMatched
                        ? `Matched! Great ${selectedGesture.name}!`
                        : currentDetectedDef
                        ? `Currently seeing ${currentDetectedDef.name}`
                        : handsCount === 0
                        ? 'Hold your hand inside the camera view'
                        : 'Adjust fingers to match the steps on the right'}
                    </p>
                  </div>
                </div>

                {selectedGesture.id === 'stop' && stopHoldProgress > 0 && stopHoldProgress < 1 ? (
                  <div className="w-28">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                      <span>Steady</span>
                      <span className="font-mono-num">{Math.round(stopHoldProgress * 100)}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-red-500 transition-[width] duration-75"
                        style={{ width: `${Math.round(stopHoldProgress * 100)}%` }}
                      />
                    </div>
                  </div>
                ) : selectedGesture.id === 'pointing' && livePointingAngle !== null ? (
                  <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
                    <span>Aim:</span>
                    <span
                      className="inline-block transition-transform duration-75"
                      style={{ transform: `rotate(${livePointingAngle}deg)` }}
                    >
                      ➔
                    </span>
                  </div>
                ) : isTargetMatched || isTargetLearned ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Practiced</span>
                  </span>
                ) : null}
              </div>
            )}

            {cameraStatus === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#090D1A]/85 px-4 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
                <p className="text-sm font-medium text-slate-200">
                  Starting camera &amp; loading MediaPipe Hand Landmarker...
                </p>
              </div>
            )}

            {cameraStatus === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090D1A]/95 px-6 text-center">
                <p className="text-base font-semibold text-rose-300">Camera Unavailable</p>
                <p className="max-w-md text-xs leading-relaxed text-slate-400">
                  {cameraError ||
                    'Please allow webcam access in your browser to calibrate and play Gesture Party.'}
                </p>
                <button
                  type="button"
                  onClick={onRetryCamera}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Camera</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-xs text-slate-300">
            <span>{distanceInfo.hint}</span>
            {calibration.calibratedPalmSize !== null && (
              <span className="font-mono-num text-emerald-400">
                Palm baseline saved ({Math.round(calibration.calibratedPalmSize * 100)}%)
              </span>
            )}
          </div>
        </section>

        {/* Right: Calibration Checklist OR Step-by-Step Gesture Practice Coach */}
        <aside className="flex flex-col gap-5 lg:col-span-5">
          {activeTab === 'calibrate' ? (
            <section className="flex flex-1 flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-[#141B30] p-6">
              <div className="flex flex-col gap-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Hand &amp; Camera Setup
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Hold both hands comfortably in front of your webcam so the tracker learns your
                    size and distance.
                  </p>
                </div>

                {/* Live Calibration Checklist */}
                <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0B1020]/60">
                  <li className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-slate-200">1. Webcam &amp; hand model active</span>
                    <span
                      className={`font-medium ${
                        cameraStatus === 'ready' ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {cameraStatus === 'ready' ? 'Ready' : 'Pending'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-slate-200">2. Detect one hand in frame</span>
                    <span
                      className={`font-medium ${
                        sawOneHand ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {sawOneHand ? 'Verified' : 'Show 1 hand'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-slate-200">3. Detect both hands together</span>
                    <span
                      className={`font-medium ${
                        sawTwoHands ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {sawTwoHands ? 'Verified' : 'Show 2 hands'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-slate-200">4. Distance &amp; scale baseline</span>
                    <span
                      className={`font-medium ${
                        calibration.calibratedPalmSize !== null
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {calibration.calibratedPalmSize !== null ? 'Calibrated' : 'Hold steady'}
                    </span>
                  </li>
                </ul>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleCaptureFraming}
                    disabled={avgPalmSize <= 0.04}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Capture Current Framing</span>
                  </button>
                  <span className="font-mono-num text-xs text-slate-400">
                    Scale: {avgPalmSize > 0 ? `${Math.round(avgPalmSize * 100)}%` : '—'}
                  </span>
                </div>

                {/* Sensitivity Preset */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Sliders className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>Recognition Sensitivity</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0B1020] p-1.5">
                    {(['relaxed', 'standard', 'strict'] as SensitivityPreset[]).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSelectSensitivity(preset)}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          calibration.sensitivity === preset
                            ? 'bg-[#1F2A48] text-amber-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">
                    {calibration.sensitivity === 'relaxed'
                      ? 'Relaxed: triggers faster with looser finger angles.'
                      : calibration.sensitivity === 'strict'
                      ? 'Strict: requires crisp finger positions to reduce accidental triggers.'
                      : 'Standard: balanced speed and accuracy for most webcams.'}
                  </p>
                </div>
              </div>

              {/* Bottom Calibration CTAs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('learn')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-sm font-semibold text-sky-300 transition-colors hover:bg-sky-500/20"
                >
                  <span>Practice Moves</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onStartGame}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>{isCalibrationReady ? 'Ready — Start Game' : 'Start Game'}</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="flex flex-1 flex-col gap-4 rounded-2xl border border-white/10 bg-[#141B30] p-5">
              {/* Target Gesture Coach Card */}
              <div className="flex flex-col gap-4 rounded-xl bg-[#0B1020]/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span className="text-5xl select-none" aria-hidden="true">
                      {selectedGesture.emoji}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>
                          {selectedGesture.handsRequired === 2 ? '2-Hand Move' : '1-Hand Move'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-amber-400">
                          +{selectedGesture.points} pts
                        </span>
                      </div>
                      <h2
                        className="font-display text-2xl font-extrabold"
                        style={{ color: selectedGesture.accentColor }}
                      >
                        {selectedGesture.name}
                      </h2>
                    </div>
                  </div>

                  {isTargetLearned && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Learned</span>
                    </span>
                  )}
                </div>

                {/* Step-by-step finger guide */}
                <ol className="flex flex-col gap-2 text-xs leading-relaxed text-slate-200">
                  {selectedGesture.howToSteps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="font-mono-num mt-0.5 shrink-0 font-bold text-sky-400">
                        0{i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handlePrevGesture}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <span className="font-mono-num text-xs text-slate-400">
                    {selectedIndex + 1} / {GESTURE_CATALOG.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextGesture}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* All 13 Gestures Selector Grid */}
              <div className="flex flex-1 flex-col gap-2 overflow-hidden">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-slate-200">Choose a Move to Practice</span>
                  <span className="font-mono-num">
                    {learnedCount}/{GESTURE_CATALOG.length} mastered
                  </span>
                </div>

                <div className="arcade-scroll grid flex-1 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2">
                  {GESTURE_CATALOG.map((g, idx) => {
                    const isSelected = idx === selectedIndex;
                    const done = Boolean(learnedGestures[g.id]);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-white/10 bg-[#0B1020]/60 text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="shrink-0 text-lg select-none" aria-hidden="true">
                            {g.emoji}
                          </span>
                          <span className="truncate text-xs font-semibold">{g.name}</span>
                        </div>
                        {done && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Start Game Now</span>
              </button>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
