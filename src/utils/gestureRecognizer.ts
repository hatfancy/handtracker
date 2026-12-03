import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { CalibrationSettings, GestureId, SensitivityPreset } from '../types/gestures';

export interface RecognitionOutput {
  handsCount: number;
  detectedGesture: GestureId | null;
  confidence: number;
  newlyTriggered: {
    id: GestureId;
    pointingAngleDeg?: number;
  } | null;
  pointingAngleDeg: number | null;
  stopHoldProgress: number;
  avgPalmSize: number;
}

interface SingleHandClassification {
  id: GestureId;
  confidence: number;
  pointingAngleDeg?: number;
}

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function isFingerExtended(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number,
  palmSize: number,
  extMultiplier: number
): boolean {
  const wrist = lm[0];
  const dTip = dist(wrist, lm[tipIdx]);
  const dPip = dist(wrist, lm[pipIdx]);
  const dMcp = dist(wrist, lm[mcpIdx]);
  const dMcpTip = dist(lm[mcpIdx], lm[tipIdx]);
  const dMcpPip = dist(lm[mcpIdx], lm[pipIdx]);

  return (
    dTip > dPip * extMultiplier &&
    dTip > dMcp * 1.2 &&
    dMcpTip > dMcpPip * 1.08 &&
    dMcpTip > palmSize * 0.62
  );
}

function isFingerCurled(
  lm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  tipIdx: number,
  palmSize: number
): boolean {
  const wrist = lm[0];
  const dTip = dist(wrist, lm[tipIdx]);
  const dPip = dist(wrist, lm[pipIdx]);
  const dMcpTip = dist(lm[mcpIdx], lm[tipIdx]);

  return dTip < dPip * 1.08 || dMcpTip < palmSize * 0.72;
}

interface SensitivityParams {
  extMultiplier: number;
  pinchRatio: number;
  thumbRatio: number;
  clapTravelRatio: number;
  requiredFrames: number;
}

function getSensitivityParams(preset: SensitivityPreset): SensitivityParams {
  switch (preset) {
    case 'relaxed':
      return {
        extMultiplier: 1.04,
        pinchRatio: 0.44,
        thumbRatio: 0.28,
        clapTravelRatio: 0.68,
        requiredFrames: 2,
      };
    case 'strict':
      return {
        extMultiplier: 1.15,
        pinchRatio: 0.32,
        thumbRatio: 0.39,
        clapTravelRatio: 0.95,
        requiredFrames: 4,
      };
    case 'standard':
    default:
      return {
        extMultiplier: 1.1,
        pinchRatio: 0.38,
        thumbRatio: 0.34,
        clapTravelRatio: 0.85,
        requiredFrames: 3,
      };
  }
}

function classifySingleHand(
  lm: NormalizedLandmark[],
  params: SensitivityParams
): SingleHandClassification | null {
  if (!lm || lm.length < 21) return null;

  const wrist = lm[0];
  const midMcp = lm[9];
  const palmSize = dist(wrist, midMcp);
  if (palmSize < 0.025) return null;

  const indexExt = isFingerExtended(lm, 5, 6, 8, palmSize, params.extMultiplier);
  const middleExt = isFingerExtended(lm, 9, 10, 12, palmSize, params.extMultiplier);
  const ringExt = isFingerExtended(lm, 13, 14, 16, palmSize, params.extMultiplier);
  const pinkyExt = isFingerExtended(lm, 17, 18, 20, palmSize, params.extMultiplier);

  const indexCurled = isFingerCurled(lm, 5, 6, 8, palmSize);
  const middleCurled = isFingerCurled(lm, 9, 10, 12, palmSize);
  const ringCurled = isFingerCurled(lm, 13, 14, 16, palmSize);
  const pinkyCurled = isFingerCurled(lm, 17, 18, 20, palmSize);

  const thumbTip = lm[4];
  const thumbIp = lm[3];
  const thumbMcp = lm[2];
  const indexMcp = lm[5];
  const pinkyMcp = lm[17];

  const thumbOut =
    dist(thumbTip, indexMcp) > palmSize * 0.5 &&
    dist(thumbTip, pinkyMcp) > dist(thumbIp, pinkyMcp) * 0.94;

  const thumbWideOut =
    dist(thumbTip, indexMcp) > palmSize * 0.68 &&
    dist(thumbTip, pinkyMcp) > dist(thumbIp, pinkyMcp) * 1.02;

  const thumbDx = thumbTip.x - thumbMcp.x;
  const thumbDy = thumbTip.y - thumbMcp.y;
  const thumbUp =
    thumbOut &&
    thumbDy < -palmSize * params.thumbRatio &&
    Math.abs(thumbDy) > Math.abs(thumbDx) * 1.02;
  const thumbDown =
    thumbOut &&
    thumbDy > palmSize * params.thumbRatio &&
    Math.abs(thumbDy) > Math.abs(thumbDx) * 1.02;

  const thumbIndexDist = dist(thumbTip, lm[8]) / palmSize;
  const isThumbIndexTouching = thumbIndexDist < params.pinchRatio;

  // 1. OK SIGN: thumb & index touch in circle, middle/ring/pinky extended
  if (isThumbIndexTouching && middleExt && ringExt && pinkyExt) {
    return { id: 'ok', confidence: 0.94 };
  }

  // 2. PINCH: thumb & index tips pinch together while other 3 fingers stay curled
  if (
    isThumbIndexTouching &&
    !middleExt &&
    !ringExt &&
    !pinkyExt &&
    dist(lm[8], indexMcp) > palmSize * 0.42
  ) {
    return { id: 'pinch', confidence: 0.9 };
  }

  // 3. I LOVE YOU vs ROCK ON: index & pinky extended, middle & ring curled
  if (indexExt && pinkyExt && !middleExt && !ringExt) {
    if (thumbWideOut) {
      return { id: 'ily', confidence: 0.92 };
    }
    return { id: 'rock_on', confidence: 0.93 };
  }

  // 4. CALL ME: thumb & pinky extended, index/middle/ring curled
  if (thumbOut && pinkyExt && !indexExt && !middleExt && !ringExt) {
    return { id: 'call_me', confidence: 0.92 };
  }

  // 5. CROSSED FINGERS vs PEACE SIGN: index & middle extended, ring & pinky curled
  if (indexExt && middleExt && !ringExt && !pinkyExt) {
    const indexMiddleDist = dist(lm[8], lm[12]) / palmSize;
    if (indexMiddleDist < 0.21) {
      return { id: 'crossed_fingers', confidence: 0.9 };
    }
    if (indexMiddleDist >= 0.23) {
      return { id: 'peace', confidence: 0.93 };
    }
  }

  // 6. THREE FINGERS: index, middle, ring extended; pinky curled
  if (indexExt && middleExt && ringExt && !pinkyExt) {
    return { id: 'three_fingers', confidence: 0.91 };
  }

  // 7. FINGER GUN vs POINTING: only index extended, middle/ring/pinky curled
  if (indexExt && !middleExt && !ringExt && !pinkyExt) {
    if (thumbWideOut && dist(thumbTip, lm[8]) > palmSize * 0.95) {
      return { id: 'finger_gun', confidence: 0.91 };
    }
    const screenDx = -(lm[8].x - lm[5].x);
    const screenDy = lm[8].y - lm[5].y;
    const angleDeg = (Math.atan2(screenDy, screenDx) * 180) / Math.PI;
    return { id: 'pointing', confidence: 0.92, pointingAngleDeg: angleDeg };
  }

  // 8. THUMBS UP, THUMBS DOWN, & FIST: all 4 fingers curled
  if (indexCurled && middleCurled && ringCurled && pinkyCurled) {
    if (thumbUp) {
      return { id: 'thumbs_up', confidence: 0.93 };
    }
    if (thumbDown) {
      return { id: 'thumbs_down', confidence: 0.93 };
    }
    return { id: 'fist', confidence: 0.91 };
  }

  // 9. VULCAN SALUTE, FOUR FINGERS, & OPEN PALM: all 4 fingers extended
  if (indexExt && middleExt && ringExt && pinkyExt) {
    const gapIM = dist(lm[8], lm[12]);
    const gapMR = dist(lm[12], lm[16]);
    const gapRP = dist(lm[16], lm[20]);

    if (
      gapMR > palmSize * 0.46 &&
      gapMR > gapIM * 1.32 &&
      gapMR > gapRP * 1.32
    ) {
      return { id: 'vulcan', confidence: 0.91 };
    }

    const thumbTuckedInPalm = !thumbOut || dist(thumbTip, midMcp) < palmSize * 0.68;
    if (thumbTuckedInPalm) {
      return { id: 'four_fingers', confidence: 0.91 };
    }

    return { id: 'open_palm', confidence: 0.95 };
  }

  return null;
}

function detectHeartHands(lmA: NormalizedLandmark[], lmB: NormalizedLandmark[]): boolean {
  const palmA = dist(lmA[0], lmA[9]);
  const palmB = dist(lmB[0], lmB[9]);
  const avgPalm = (palmA + palmB) * 0.5;
  if (avgPalm < 0.03) return false;

  const wristSeparation = dist(lmA[0], lmB[0]);
  if (wristSeparation < avgPalm * 0.6) return false;

  const indexTipDist = dist(lmA[8], lmB[8]);
  const thumbTipDist = dist(lmA[4], lmB[4]);

  const topMeet = indexTipDist < avgPalm * 0.95;
  const bottomMeet = thumbTipDist < avgPalm * 0.95;

  const avgIndexY = (lmA[8].y + lmB[8].y) * 0.5;
  const avgThumbY = (lmA[4].y + lmB[4].y) * 0.5;

  const heartOrientation = avgThumbY > avgIndexY + avgPalm * 0.16;

  return topMeet && bottomMeet && heartOrientation;
}

export class GestureRecognizerEngine {
  private rawHistory: Array<GestureId | null> = [];
  private handDistHistory: Array<{ t: number; dist: number; avgPalm: number }> = [];
  private lastClapTime = 0;
  private lockedGesture: GestureId | null = null;
  private neutralFrames = 0;
  private lastTwoHandTime = 0;
  private lastTwoHandId: GestureId | null = null;

  // For Open Palm vs Stop hold detection
  private lastPalmCenter: { x: number; y: number } | null = null;
  private steadyOpenPalmStartTime: number | null = null;
  private stopTriggeredThisHold = false;
  private activeClapDisplayUntil = 0;

  private calibration: CalibrationSettings = {
    sensitivity: 'standard',
    calibratedPalmSize: null,
  };

  public setCalibration(settings: CalibrationSettings): void {
    this.calibration = settings;
  }

  public reset(): void {
    this.rawHistory = [];
    this.handDistHistory = [];
    this.lastClapTime = 0;
    this.lockedGesture = null;
    this.neutralFrames = 0;
    this.lastTwoHandTime = 0;
    this.lastTwoHandId = null;
    this.lastPalmCenter = null;
    this.steadyOpenPalmStartTime = null;
    this.stopTriggeredThisHold = false;
    this.activeClapDisplayUntil = 0;
  }

  public update(landmarksList: NormalizedLandmark[][], now: number): RecognitionOutput {
    const handsCount = landmarksList.length;
    const params = getSensitivityParams(this.calibration.sensitivity);

    let avgPalmSize = 0;
    if (handsCount > 0) {
      let sum = 0;
      for (const lm of landmarksList) {
        sum += dist(lm[0], lm[9]);
      }
      avgPalmSize = sum / handsCount;
    }

    if (handsCount === 0) {
      this.rawHistory.push(null);
      if (this.rawHistory.length > 6) this.rawHistory.shift();
      this.handDistHistory = [];
      this.lastPalmCenter = null;
      this.steadyOpenPalmStartTime = null;
      this.stopTriggeredThisHold = false;
      this.neutralFrames++;
      if (this.neutralFrames >= 3) {
        this.lockedGesture = null;
      }

      const clapHolding = now < this.activeClapDisplayUntil;
      return {
        handsCount: 0,
        detectedGesture: clapHolding ? 'clap' : null,
        confidence: clapHolding ? 0.95 : 0,
        newlyTriggered: null,
        pointingAngleDeg: null,
        stopHoldProgress: 0,
        avgPalmSize: 0,
      };
    }

    // 1. Movement-based CLAP detection when 2 hands are visible
    let clapDetectedNow = false;
    if (handsCount >= 2) {
      const lmA = landmarksList[0];
      const lmB = landmarksList[1];
      const palmDist = dist(lmA[9], lmB[9]);
      const rawAvgPalm = (dist(lmA[0], lmA[9]) + dist(lmB[0], lmB[9])) * 0.5;
      const effectivePalm = this.calibration.calibratedPalmSize
        ? (rawAvgPalm + this.calibration.calibratedPalmSize) * 0.5
        : rawAvgPalm;

      this.handDistHistory.push({ t: now, dist: palmDist, avgPalm: effectivePalm });
      while (this.handDistHistory.length > 0 && now - this.handDistHistory[0].t > 360) {
        this.handDistHistory.shift();
      }

      if (now - this.lastClapTime > 650 && this.handDistHistory.length >= 3) {
        let peakDist = 0;
        for (const sample of this.handDistHistory) {
          if (sample.dist > peakDist) peakDist = sample.dist;
        }
        const closeThreshold = Math.max(0.16, effectivePalm * 1.32);
        const travelDelta = peakDist - palmDist;
        const requiredTravel = Math.max(0.08, effectivePalm * params.clapTravelRatio);

        if (palmDist < closeThreshold && travelDelta > requiredTravel) {
          clapDetectedNow = true;
          this.lastClapTime = now;
          this.activeClapDisplayUntil = now + 550;
          this.handDistHistory = [];
        }
      }
    } else {
      this.handDistHistory = [];
    }

    if (clapDetectedNow) {
      this.lockedGesture = 'clap';
      this.neutralFrames = 0;
      this.steadyOpenPalmStartTime = null;
      this.stopTriggeredThisHold = false;
      this.rawHistory = ['clap', 'clap', 'clap'];
      return {
        handsCount,
        detectedGesture: 'clap',
        confidence: 0.97,
        newlyTriggered: { id: 'clap' },
        pointingAngleDeg: null,
        stopHoldProgress: 0,
        avgPalmSize,
      };
    }

    // 2. Classify each visible hand
    const singleResults = landmarksList.map((lm) => classifySingleHand(lm, params));
    let frameGesture: GestureId | null = null;
    let frameConfidence = 0;
    let pointingAngleDeg: number | null = null;

    if (handsCount >= 2) {
      const lmA = landmarksList[0];
      const lmB = landmarksList[1];
      const rA = singleResults[0];
      const rB = singleResults[1];
      const palmDist = dist(lmA[9], lmB[9]);

      if (detectHeartHands(lmA, lmB)) {
        frameGesture = 'heart_hands';
        frameConfidence = 0.94;
      } else if (rA?.id === 'fist' && rB?.id === 'fist' && palmDist < avgPalmSize * 1.45) {
        frameGesture = 'fist_bump';
        frameConfidence = 0.94;
      } else if (rA?.id === 'thumbs_up' && rB?.id === 'thumbs_up') {
        frameGesture = 'double_thumbs_up';
        frameConfidence = 0.95;
      } else if (rA?.id === 'peace' && rB?.id === 'peace') {
        frameGesture = 'double_peace';
        frameConfidence = 0.94;
      } else if (
        (rA?.id === 'rock_on' || rA?.id === 'ily') &&
        (rB?.id === 'rock_on' || rB?.id === 'ily')
      ) {
        frameGesture = 'double_rock';
        frameConfidence = 0.94;
      } else if (rA?.id === 'ok' && rB?.id === 'ok') {
        frameGesture = 'double_ok';
        frameConfidence = 0.94;
      } else if (rA?.id === 'pointing' && rB?.id === 'pointing') {
        frameGesture = 'double_pointing';
        frameConfidence = 0.93;
      }

      if (frameGesture) {
        this.lastTwoHandTime = now;
        this.lastTwoHandId = frameGesture;
      }
    }

    // Fallback to single hand gesture if no two-hand combo matched
    if (!frameGesture) {
      const valid = singleResults.find((r) => r !== null) ?? null;
      if (valid) {
        const isReleasingDouble =
          this.lastTwoHandId !== null &&
          now - this.lastTwoHandTime < 280 &&
          ((this.lastTwoHandId === 'double_thumbs_up' && valid.id === 'thumbs_up') ||
            (this.lastTwoHandId === 'double_peace' && valid.id === 'peace') ||
            (this.lastTwoHandId === 'double_rock' &&
              (valid.id === 'rock_on' || valid.id === 'ily')) ||
            (this.lastTwoHandId === 'double_ok' && valid.id === 'ok') ||
            (this.lastTwoHandId === 'double_pointing' && valid.id === 'pointing') ||
            (this.lastTwoHandId === 'fist_bump' && valid.id === 'fist'));

        if (isReleasingDouble && this.lastTwoHandId) {
          frameGesture = this.lastTwoHandId;
          frameConfidence = 0.88;
        } else {
          frameGesture = valid.id;
          frameConfidence = valid.confidence;
          if (valid.pointingAngleDeg !== undefined) {
            pointingAngleDeg = valid.pointingAngleDeg;
          }
        }
      }
    }

    // 3. Temporal smoothing across recent frames (prevent flickering)
    this.rawHistory.push(frameGesture);
    if (this.rawHistory.length > 5) {
      this.rawHistory.shift();
    }

    const counts = new Map<GestureId, number>();
    for (const item of this.rawHistory) {
      if (item) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      }
    }

    let stableGesture: GestureId | null = null;
    let bestCount = 0;
    for (const [gid, c] of counts.entries()) {
      if (c > bestCount) {
        bestCount = c;
        stableGesture = gid;
      }
    }

    const requiredFrames =
      stableGesture === 'heart_hands' || stableGesture === 'double_thumbs_up'
        ? Math.max(2, params.requiredFrames)
        : params.requiredFrames;
    if (bestCount < requiredFrames) {
      stableGesture = null;
    }

    // 4. Open Palm vs Stop (steady hold check)
    let stopHoldProgress = 0;
    if (stableGesture === 'open_palm') {
      const primaryPalm = landmarksList[0][9];
      let movement = 0;
      if (this.lastPalmCenter) {
        movement = Math.hypot(
          primaryPalm.x - this.lastPalmCenter.x,
          primaryPalm.y - this.lastPalmCenter.y
        );
      }
      this.lastPalmCenter = { x: primaryPalm.x, y: primaryPalm.y };

      if (movement < 0.014) {
        if (this.steadyOpenPalmStartTime === null) {
          this.steadyOpenPalmStartTime = now;
        }
        const heldMs = now - this.steadyOpenPalmStartTime;
        const holdRequiredMs = 700;
        stopHoldProgress = Math.min(1, heldMs / holdRequiredMs);

        if (heldMs >= holdRequiredMs) {
          stableGesture = 'stop';
        }
      } else {
        this.steadyOpenPalmStartTime = null;
        this.stopTriggeredThisHold = false;
        stopHoldProgress = 0;
      }
    } else {
      this.lastPalmCenter = null;
      this.steadyOpenPalmStartTime = null;
      this.stopTriggeredThisHold = false;
    }

    // 5. Trigger-Once Logic
    let newlyTriggered: RecognitionOutput['newlyTriggered'] = null;

    if (stableGesture === null) {
      this.neutralFrames++;
      if (this.neutralFrames >= 3) {
        this.lockedGesture = null;
      }
    } else {
      this.neutralFrames = 0;
      if (stableGesture !== this.lockedGesture) {
        if (stableGesture === 'stop' && this.stopTriggeredThisHold) {
          // already triggered stop
        } else {
          this.lockedGesture = stableGesture;
          if (stableGesture === 'stop') {
            this.stopTriggeredThisHold = true;
          }
          newlyTriggered = {
            id: stableGesture,
            pointingAngleDeg: pointingAngleDeg ?? undefined,
          };
        }
      }
    }

    const displayGesture =
      now < this.activeClapDisplayUntil && !stableGesture ? 'clap' : stableGesture;

    return {
      handsCount,
      detectedGesture: displayGesture,
      confidence: displayGesture ? Math.max(0.85, frameConfidence) : 0,
      newlyTriggered,
      pointingAngleDeg: displayGesture === 'pointing' ? pointingAngleDeg : null,
      stopHoldProgress,
      avgPalmSize,
    };
  }
}
