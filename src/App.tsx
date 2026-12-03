import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CalibrationLearnView } from './components/CalibrationLearnView';
import { GestureGuidePanel } from './components/GestureGuidePanel';
import { GestureStageDisplay } from './components/GestureStageDisplay';
import {
  ParticleBurstHandle,
  ParticleStageCanvas,
} from './components/ParticleStageCanvas';
import { WebcamTrackerPanel } from './components/WebcamTrackerPanel';
import {
  CHALLENGE_ROUND_SECONDS,
  CalibrationSettings,
  GESTURE_CATALOG,
  GESTURE_MAP,
  GameMode,
  GameState,
  GestureDefinition,
  GestureId,
  TriggeredGestureEvent,
  pickNextChallengeGesture,
} from './types/gestures';
import { GestureRecognizerEngine } from './utils/gestureRecognizer';
import { soundEngine } from './utils/soundEngine';

const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const CDN_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';

const HAND_COLORS = [
  { line: '#38BDF8', dot: '#E0F2FE' },
  { line: '#FBBF24', dot: '#FEF3C7' },
];

const BEST_SCORE_KEY = 'gesture_party_best_score';

function readBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>('challenge');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [gestureCount, setGestureCount] = useState(0);
  const [round, setRound] = useState(1);
  const [targetGesture, setTargetGesture] = useState<GestureDefinition | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(CHALLENGE_ROUND_SECONDS * 1000);
  const [handsCount, setHandsCount] = useState(0);
  const [currentGesture, setCurrentGesture] = useState<GestureId | null>(null);
  const [livePointingAngle, setLivePointingAngle] = useState<number | null>(null);
  const [stopHoldProgress, setStopHoldProgress] = useState(0);
  const [activeEvent, setActiveEvent] = useState<TriggeredGestureEvent | null>(null);
  const [performedCounts, setPerformedCounts] = useState<Partial<Record<GestureId, number>>>({});
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [avgPalmSize, setAvgPalmSize] = useState(0);
  const [calibration, setCalibration] = useState<CalibrationSettings>({
    sensitivity: 'standard',
    calibratedPalmSize: null,
  });
  const [learnedGestures, setLearnedGestures] = useState<Partial<Record<GestureId, boolean>>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleRef = useRef<ParticleBurstHandle | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const engineRef = useRef<GestureRecognizerEngine>(new GestureRecognizerEngine());
  const eventUidRef = useRef(0);
  const gameStateRef = useRef<GameState>(gameState);
  const gameModeRef = useRef<GameMode>(gameMode);
  const roundRef = useRef<number>(round);
  const targetGestureRef = useRef<GestureDefinition | null>(targetGesture);
  const timeLeftMsRef = useRef<number>(timeLeftMs);
  const isCelebratingRoundRef = useRef<boolean>(false);
  const roundAdvanceTimeoutRef = useRef<number | null>(null);
  const lastTickSecondRef = useRef<number | null>(null);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  useEffect(() => {
    roundRef.current = round;
  }, [round]);

  useEffect(() => {
    targetGestureRef.current = targetGesture;
  }, [targetGesture]);

  useEffect(() => {
    timeLeftMsRef.current = timeLeftMs;
  }, [timeLeftMs]);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(score));
      } catch {
        // Ignore storage errors
      }
    }
  }, [score, bestScore]);

  useEffect(() => {
    engineRef.current.setCalibration(calibration);
  }, [calibration]);

  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // 10-second Challenge countdown loop
  useEffect(() => {
    if (gameState !== 'PLAYING' || gameMode !== 'challenge' || cameraStatus !== 'ready') {
      return;
    }

    let lastTick = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const dt = now - lastTick;
      lastTick = now;

      if (isCelebratingRoundRef.current || gameStateRef.current !== 'PLAYING') {
        return;
      }

      setTimeLeftMs((prev) => {
        const next = Math.max(0, prev - dt);
        const wholeSec = Math.ceil(next / 1000);
        if (wholeSec > 0 && wholeSec <= 3 && lastTickSecondRef.current !== wholeSec) {
          lastTickSecondRef.current = wholeSec;
          soundEngine.playTick(true);
        }

        if (next <= 0) {
          isCelebratingRoundRef.current = false;
          setActiveEvent(null);
          setGameState('GAME_OVER');
          soundEngine.playGameOver();
          return 0;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [gameState, gameMode, cameraStatus]);

  // Re-bind active MediaStream whenever switching between Calibrate/Learn and Playing views
  useEffect(() => {
    if (
      gameState !== 'CALIBRATE_LEARN' &&
      gameState !== 'PLAYING' &&
      gameState !== 'PAUSED' &&
      gameState !== 'GAME_OVER'
    ) {
      return;
    }
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      video.play().catch(() => {});
    }
  }, [gameState]);

  const drawLandmarksOverlay = useCallback((landmarksList: NormalizedLandmark[][]) => {
    const canvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const connections = HandLandmarker.HAND_CONNECTIONS;

    landmarksList.forEach((landmarks, handIdx) => {
      const palette = HAND_COLORS[handIdx % HAND_COLORS.length];

      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      for (const conn of connections) {
        const start = landmarks[conn.start];
        const end = landmarks[conn.end];
        if (!start || !end) continue;
        ctx.beginPath();
        ctx.moveTo(start.x * width, start.y * height);
        ctx.lineTo(end.x * width, end.y * height);
        ctx.stroke();
      }

      for (let i = 0; i < landmarks.length; i++) {
        const pt = landmarks[i];
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.fillStyle = isTip ? '#FFFFFF' : palette.dot;
        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, isTip ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }, []);

  const stopCameraAndLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const initLandmarkerAndCamera = useCallback(async () => {
    setCameraStatus('loading');
    setCameraError(null);

    try {
      // 1. Request browser webcam access
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support webcam access (getUserMedia).');
      }

      if (!streamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
          },
          audio: false,
        });
        streamRef.current = stream;
      }

      const video = videoRef.current;
      if (video && video.srcObject !== streamRef.current) {
        video.srcObject = streamRef.current;
        await new Promise<void>((resolve) => {
          const onMeta = () => {
            video.removeEventListener('loadedmetadata', onMeta);
            resolve();
          };
          if (video.readyState >= 1) {
            resolve();
          } else {
            video.addEventListener('loadedmetadata', onMeta);
          }
        });
        await video.play();
      }

      // 2. Initialize MediaPipe HandLandmarker once
      if (!handLandmarkerRef.current) {
        let vision;
        try {
          vision = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}wasm`);
        } catch {
          vision = await FilesetResolver.forVisionTasks(CDN_WASM_URL);
        }

        try {
          handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: HAND_MODEL_URL,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        } catch {
          handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: HAND_MODEL_URL,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        }
      }

      setCameraStatus('ready');
      lastVideoTimeRef.current = -1;

      const detectLoop = () => {
        const vid = videoRef.current;
        const landmarker = handLandmarkerRef.current;

        if (vid && landmarker && vid.readyState >= 2) {
          if (vid.currentTime !== lastVideoTimeRef.current) {
            lastVideoTimeRef.current = vid.currentTime;
            const now = performance.now();
            const result = landmarker.detectForVideo(vid, now);
            const landmarks = result.landmarks ?? [];

            drawLandmarksOverlay(landmarks);

            if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'CALIBRATE_LEARN') {
              const output = engineRef.current.update(landmarks, now);
              setHandsCount(output.handsCount);
              setCurrentGesture(output.detectedGesture);
              setLivePointingAngle(output.pointingAngleDeg);
              setStopHoldProgress(output.stopHoldProgress);
              setAvgPalmSize(output.avgPalmSize);

              if (gameStateRef.current === 'CALIBRATE_LEARN') {
                if (output.newlyTriggered) {
                  const triggeredId = output.newlyTriggered.id;
                  soundEngine.playGesture(triggeredId);
                  setLearnedGestures((prev) =>
                    prev[triggeredId] ? prev : { ...prev, [triggeredId]: true }
                  );
                } else if (output.detectedGesture) {
                  const detectedId = output.detectedGesture;
                  setLearnedGestures((prev) =>
                    prev[detectedId] ? prev : { ...prev, [detectedId]: true }
                  );
                }
              } else if (gameModeRef.current === 'challenge') {
                const target = targetGestureRef.current;
                const matched =
                  target &&
                  !isCelebratingRoundRef.current &&
                  (output.newlyTriggered?.id === target.id ||
                    output.detectedGesture === target.id);

                if (matched && target) {
                  isCelebratingRoundRef.current = true;
                  const uid = ++eventUidRef.current;
                  const speedBonus = Math.round((timeLeftMsRef.current / 1000) * 15);
                  const totalPoints = target.points + speedBonus;

                  setScore((prev) => prev + totalPoints);
                  setGestureCount((prev) => prev + 1);
                  setPerformedCounts((prev) => ({
                    ...prev,
                    [target.id]: (prev[target.id] ?? 0) + 1,
                  }));

                  setActiveEvent({
                    uid,
                    gesture: target,
                    timestamp: now,
                    pointingAngleDeg:
                      output.newlyTriggered?.pointingAngleDeg ??
                      output.pointingAngleDeg ??
                      undefined,
                    pointsAwarded: totalPoints,
                  });

                  soundEngine.playGesture(target.id);
                  particleRef.current?.emitForGesture(target.id);

                  if (
                    target.id === 'fist' ||
                    target.id === 'clap' ||
                    target.id === 'double_thumbs_up' ||
                    target.id === 'fist_bump' ||
                    target.id === 'double_rock'
                  ) {
                    setIsShaking(true);
                    window.setTimeout(() => setIsShaking(false), 380);
                  }

                  if (roundAdvanceTimeoutRef.current !== null) {
                    window.clearTimeout(roundAdvanceTimeoutRef.current);
                  }
                  roundAdvanceTimeoutRef.current = window.setTimeout(() => {
                    roundAdvanceTimeoutRef.current = null;
                    if (gameStateRef.current !== 'PLAYING') return;
                    const nextRound = roundRef.current + 1;
                    const nextTarget = pickNextChallengeGesture(nextRound, target.id);
                    engineRef.current.reset();
                    lastTickSecondRef.current = null;
                    setActiveEvent(null);
                    setRound(nextRound);
                    setTargetGesture(nextTarget);
                    setTimeLeftMs(CHALLENGE_ROUND_SECONDS * 1000);
                    isCelebratingRoundRef.current = false;
                  }, 1050);
                }
              } else if (output.newlyTriggered) {
                const gestureDef = GESTURE_MAP[output.newlyTriggered.id];
                const uid = ++eventUidRef.current;

                setScore((prev) => prev + gestureDef.points);
                setGestureCount((prev) => prev + 1);
                setPerformedCounts((prev) => ({
                  ...prev,
                  [gestureDef.id]: (prev[gestureDef.id] ?? 0) + 1,
                }));

                setActiveEvent({
                  uid,
                  gesture: gestureDef,
                  timestamp: now,
                  pointingAngleDeg: output.newlyTriggered.pointingAngleDeg,
                  pointsAwarded: gestureDef.points,
                });

                soundEngine.playGesture(gestureDef.id);
                particleRef.current?.emitForGesture(gestureDef.id);

                if (
                  gestureDef.id === 'fist' ||
                  gestureDef.id === 'clap' ||
                  gestureDef.id === 'double_thumbs_up' ||
                  gestureDef.id === 'fist_bump' ||
                  gestureDef.id === 'double_rock'
                ) {
                  setIsShaking(true);
                  window.setTimeout(() => setIsShaking(false), 380);
                }
              }
            } else {
              setHandsCount(landmarks.length);
            }
          }
        }

        rafRef.current = requestAnimationFrame(detectLoop);
      };

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(detectLoop);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not access webcam. Please check camera permissions.';
      setCameraError(msg);
      setCameraStatus('error');
    }
  }, [drawLandmarksOverlay]);

  useEffect(() => {
    return () => {
      if (roundAdvanceTimeoutRef.current !== null) {
        window.clearTimeout(roundAdvanceTimeoutRef.current);
      }
      stopCameraAndLoop();
      handLandmarkerRef.current?.close();
      handLandmarkerRef.current = null;
    };
  }, [stopCameraAndLoop]);

  const beginRoundSession = (mode: GameMode) => {
    if (roundAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(roundAdvanceTimeoutRef.current);
      roundAdvanceTimeoutRef.current = null;
    }
    isCelebratingRoundRef.current = false;
    lastTickSecondRef.current = null;
    engineRef.current.reset();
    particleRef.current?.clear();
    setScore(0);
    setGestureCount(0);
    setPerformedCounts({});
    setActiveEvent(null);
    setCurrentGesture(null);
    setLivePointingAngle(null);
    setStopHoldProgress(0);
    setRound(1);
    setTimeLeftMs(CHALLENGE_ROUND_SECONDS * 1000);
    setTargetGesture(mode === 'challenge' ? pickNextChallengeGesture(1, null) : null);
  };

  const handleStartGame = async () => {
    soundEngine.unlock();
    beginRoundSession(gameMode);
    setGameState('PLAYING');
    await initLandmarkerAndCamera();
  };

  const handleOpenCalibrate = async () => {
    soundEngine.unlock();
    if (roundAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(roundAdvanceTimeoutRef.current);
      roundAdvanceTimeoutRef.current = null;
    }
    isCelebratingRoundRef.current = false;
    engineRef.current.reset();
    setCurrentGesture(null);
    setStopHoldProgress(0);
    setGameState('CALIBRATE_LEARN');
    await initLandmarkerAndCamera();
  };

  const handleTogglePause = () => {
    if (gameState === 'PLAYING') {
      setGameState('PAUSED');
      setStopHoldProgress(0);
    } else if (gameState === 'PAUSED') {
      engineRef.current.reset();
      setGameState('PLAYING');
    }
  };

  const handleRestart = () => {
    soundEngine.unlock();
    beginRoundSession(gameMode);
    setGameState('PLAYING');
    if (cameraStatus !== 'ready') {
      initLandmarkerAndCamera();
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by iframe permissions; ignore gracefully
    }
  };

  const detectedDef = currentGesture ? GESTURE_MAP[currentGesture] : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1020] text-slate-100">
      {/* Top Bar: strict 3-zone layout */}
      <header className="flex items-center justify-between gap-8 border-b border-white/10 bg-[#0B1020]/90 px-6 py-3.5 backdrop-blur-md">
        {/* Zone 1: Brand Wordmark */}
        <span className="font-display whitespace-nowrap shrink-0 text-xl font-extrabold tracking-tight text-white">
          GESTURE PARTY
        </span>

        {/* Zone 2: Live Unboxed Metrics (visible during active play / pause / game over) */}
        {gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'GAME_OVER' ? (
          <div className="hidden items-center gap-4 text-sm text-slate-300 md:flex">
            {gameMode === 'challenge' && (
              <>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-slate-400">Round</span>
                  <span className="font-mono-num font-bold text-white">{round}</span>
                </div>
                <span aria-hidden="true" className="text-slate-600">·</span>
              </>
            )}
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Score</span>
              <span className="font-mono-num font-bold text-amber-400">
                {score.toLocaleString()}
              </span>
            </div>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Best</span>
              <span className="font-mono-num font-bold text-sky-400">
                {bestScore.toLocaleString()}
              </span>
            </div>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Hands</span>
              <span className="font-mono-num font-bold text-emerald-400">
                {handsCount} / 2
              </span>
            </div>
          </div>
        ) : (
          <div className="hidden items-center gap-4 text-sm text-slate-400 md:flex">
            <span className="whitespace-nowrap">Real-Time Webcam Hand Arcade</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">10s Gesture Survival</span>
          </div>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="flex shrink-0 items-center">
          {gameState === 'TITLE_MENU' || gameState === 'CALIBRATE_LEARN' ? (
            <button
              type="button"
              onClick={handleStartGame}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Start Game</span>
            </button>
          ) : gameState === 'GAME_OVER' ? (
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleTogglePause}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              {gameState === 'PAUSED' ? (
                <>
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      {gameState === 'TITLE_MENU' ? (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-6 py-10">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Hero Title Column */}
            <div className="flex flex-col items-start gap-6 lg:col-span-7">
              <p className="text-sm font-medium text-sky-400">
                10-Second Gesture Survival · Dual-Hand Webcam Tracking
              </p>
              <h1 className="font-display max-w-xl text-balance text-5xl font-extrabold tracking-tight text-white sm:text-6xl">
                READY TO PLAY?
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-slate-300">
                Show your hands and let the fun begin! In Challenge Mode, the game picks tough hand
                gestures and gives you 10 seconds to nail each one—miss the timer and you&apos;re
                out.
              </p>

              {/* Mode Selector */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-slate-400">Select Game Mode</span>
                <div className="inline-flex rounded-xl border border-white/10 bg-[#141B30] p-1">
                  <button
                    type="button"
                    onClick={() => setGameMode('challenge')}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                      gameMode === 'challenge'
                        ? 'bg-[#243154] text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    10s Challenge (Elimination)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameMode('freeplay')}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                      gameMode === 'freeplay'
                        ? 'bg-[#243154] text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Free Play (No Timer)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="inline-flex min-h-[52px] items-center gap-3 whitespace-nowrap rounded-xl bg-amber-500 px-8 py-3.5 text-base font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02] hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>Start Game</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCalibrate}
                  className="inline-flex min-h-[52px] items-center gap-2.5 whitespace-nowrap rounded-xl border border-white/15 bg-[#141B30] px-6 py-3.5 text-sm font-bold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <Sliders className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span>Calibrate &amp; Learn</span>
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Webcam permission is requested only when you start or calibrate. Runs 100% locally
                in your browser.
              </p>
            </div>

            {/* Gesture Preview Roster Card */}
            <div className="rounded-2xl border border-white/10 bg-[#141B30] p-6 lg:col-span-5">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {GESTURE_CATALOG.length} Live Gestures
                </h2>
                <span className="text-xs text-slate-400">1-Hand &amp; 2-Hand Combos</span>
              </div>
              <div className="arcade-scroll grid max-h-[380px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2">
                {GESTURE_CATALOG.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center gap-2.5 rounded-xl bg-[#0B1020]/70 px-3 py-2"
                  >
                    <span className="text-xl select-none" aria-hidden="true">
                      {g.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-100">{g.name}</p>
                      <p className="font-mono-num text-[11px] text-amber-400">+{g.points} pts</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      ) : gameState === 'CALIBRATE_LEARN' ? (
        <CalibrationLearnView
          videoRef={videoRef}
          overlayCanvasRef={overlayCanvasRef}
          cameraStatus={cameraStatus}
          cameraError={cameraError}
          handsCount={handsCount}
          avgPalmSize={avgPalmSize}
          currentGesture={currentGesture}
          stopHoldProgress={stopHoldProgress}
          livePointingAngle={livePointingAngle}
          calibration={calibration}
          learnedGestures={learnedGestures}
          onChangeCalibration={setCalibration}
          onRetryCamera={initLandmarkerAndCamera}
          onBackToMenu={() => setGameState('TITLE_MENU')}
          onStartGame={handleStartGame}
        />
      ) : (
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
          {/* Mobile HUD summary row */}
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141B30] px-4 py-2.5 text-xs md:hidden">
            {gameMode === 'challenge' && (
              <div>
                <span className="text-slate-400">Round </span>
                <span className="font-mono-num font-bold text-white">{round}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400">Score </span>
              <span className="font-mono-num font-bold text-amber-400">
                {score.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Best </span>
              <span className="font-mono-num font-bold text-sky-400">
                {bestScore.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Hands </span>
              <span className="font-mono-num font-bold text-emerald-400">{handsCount} / 2</span>
            </div>
          </div>

          {/* 2-Column Active Play Workspace */}
          <div className="grid flex-1 gap-5 lg:grid-cols-12 lg:items-stretch">
            {/* Dominant Left/Center Stage (8 cols on desktop) */}
            <div
              ref={stageContainerRef}
              className={`relative flex min-h-[480px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141B30] lg:col-span-8 ${
                isShaking ? 'animate-stage-shake' : ''
              }`}
              style={{
                backgroundImage:
                  'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.08), transparent 62%)',
              }}
            >
              {/* Stage Toolbar */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <span className="font-semibold text-slate-100">
                    {gameState === 'GAME_OVER'
                      ? 'Game Over'
                      : gameState === 'PAUSED'
                      ? 'Paused'
                      : gameMode === 'challenge'
                      ? `Round ${round} · 10s Challenge`
                      : 'Free Play'}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>
                    {gameMode === 'challenge' && targetGesture
                      ? `Target: ${targetGesture.name}`
                      : detectedDef
                      ? `Current: ${detectedDef.name}`
                      : handsCount > 0
                      ? 'Tracking hands'
                      : 'Waiting for hands'}
                  </span>
                </div>

                {/* Game Utility Controls */}
                <div className="flex items-center gap-2">
                  {gameState !== 'GAME_OVER' && (
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"
                    >
                      {gameState === 'PAUSED' ? (
                        <>
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restart</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    aria-pressed={isMuted}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                        <span>Unmute</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Mute</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenCalibrate}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    <Sliders className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    <span>Calibrate</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-[#0B1020]/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Exit Fullscreen</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Fullscreen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Central Particle & Gesture Animation Stage */}
              <div className="relative flex-1">
                <ParticleStageCanvas ref={particleRef} />
                <GestureStageDisplay
                  activeEvent={activeEvent}
                  liveGesture={currentGesture}
                  livePointingAngleDeg={livePointingAngle}
                  handsCount={handsCount}
                  stopHoldProgress={stopHoldProgress}
                  cameraStatus={cameraStatus}
                  isPaused={gameState === 'PAUSED'}
                  isGameOver={gameState === 'GAME_OVER'}
                  gameMode={gameMode}
                  round={round}
                  score={score}
                  bestScore={bestScore}
                  targetGesture={targetGesture}
                  timeLeftMs={timeLeftMs}
                  onPlayAgain={handleRestart}
                  onOpenCalibrate={handleOpenCalibrate}
                />
              </div>

              {/* Stage Footer Readout */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0B1020]/40 px-5 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Currently Detected:</span>
                  {detectedDef ? (
                    <span
                      className="font-bold"
                      style={{ color: detectedDef.accentColor }}
                    >
                      {detectedDef.emoji} {detectedDef.name} ({detectedDef.callout})
                    </span>
                  ) : (
                    <span className="text-slate-500">None</span>
                  )}
                </div>
                <div className="text-slate-400">
                  {gameMode === 'challenge'
                    ? 'Match the target gesture within 10s — faster matches earn a speed bonus!'
                    : 'Tip: Switch gestures or relax hands briefly to trigger the same move again'}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Live Webcam + Gesture Guide (4 cols on desktop) */}
            <aside className="flex flex-col gap-5 lg:col-span-4 lg:max-h-[calc(100vh-110px)]">
              <WebcamTrackerPanel
                videoRef={videoRef}
                overlayCanvasRef={overlayCanvasRef}
                handsCount={handsCount}
                cameraStatus={cameraStatus}
                cameraError={cameraError}
                currentDetected={detectedDef}
                onRetryCamera={initLandmarkerAndCamera}
              />

              <GestureGuidePanel
                currentGesture={currentGesture}
                performedCounts={performedCounts}
              />
            </aside>
          </div>
        </main>
      )}
    </div>
  );
}
