export type GestureId =
  | 'clap'
  | 'fist'
  | 'open_palm'
  | 'peace'
  | 'crossed_fingers'
  | 'thumbs_up'
  | 'thumbs_down'
  | 'pointing'
  | 'finger_gun'
  | 'ok'
  | 'rock_on'
  | 'ily'
  | 'call_me'
  | 'three_fingers'
  | 'four_fingers'
  | 'vulcan'
  | 'pinch'
  | 'stop'
  | 'double_thumbs_up'
  | 'double_peace'
  | 'double_rock'
  | 'double_ok'
  | 'double_pointing'
  | 'fist_bump'
  | 'heart_hands';

export type GameState = 'TITLE_MENU' | 'CALIBRATE_LEARN' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type GameMode = 'challenge' | 'freeplay';

export type SensitivityPreset = 'relaxed' | 'standard' | 'strict';

export interface CalibrationSettings {
  sensitivity: SensitivityPreset;
  calibratedPalmSize: number | null;
}

export interface GestureDefinition {
  id: GestureId;
  name: string;
  callout: string;
  emoji: string;
  handsRequired: 1 | 2;
  difficulty: 'normal' | 'hard';
  points: number;
  tip: string;
  howToSteps: string[];
  accentColor: string;
  glowColor: string;
  rare?: boolean;
}

export const GESTURE_CATALOG: GestureDefinition[] = [
  {
    id: 'clap',
    name: 'Clapping',
    callout: 'CLAP!',
    emoji: '👏',
    handsRequired: 2,
    difficulty: 'hard',
    points: 250,
    tip: 'Bring both open hands together briskly',
    howToSteps: [
      'Hold both hands apart in view of the camera.',
      'Bring your palms together briskly as if clapping.',
      'Separate briefly before clapping again.',
    ],
    accentColor: '#FBBF24',
    glowColor: 'rgba(251, 191, 36, 0.35)',
    rare: true,
  },
  {
    id: 'heart_hands',
    name: 'Heart Hands',
    callout: 'LOVE!',
    emoji: '🫶',
    handsRequired: 2,
    difficulty: 'hard',
    points: 300,
    tip: 'Curve both hands together to form a heart',
    howToSteps: [
      'Hold both hands up side by side.',
      'Curve your fingers inward so both index tips meet at the top.',
      'Touch both thumb tips together below to form the bottom point.',
    ],
    accentColor: '#FB7185',
    glowColor: 'rgba(251, 113, 133, 0.38)',
    rare: true,
  },
  {
    id: 'fist_bump',
    name: 'Fist Bump',
    callout: 'BUMP IT!',
    emoji: '🤜',
    handsRequired: 2,
    difficulty: 'hard',
    points: 260,
    tip: 'Touch both closed fists together in the center',
    howToSteps: [
      'Close both hands into tight fists.',
      'Bring both fists together knuckle-to-knuckle in front of the camera.',
      'Hold briefly at the center to trigger the shockwave.',
    ],
    accentColor: '#F97316',
    glowColor: 'rgba(249, 115, 22, 0.38)',
    rare: true,
  },
  {
    id: 'double_thumbs_up',
    name: 'Double Thumbs Up',
    callout: 'DOUBLE APPROVAL!',
    emoji: '🎉',
    handsRequired: 2,
    difficulty: 'hard',
    points: 250,
    tip: 'Give thumbs up with both hands at once',
    howToSteps: [
      'Close all four fingers on both hands.',
      'Point both thumbs straight up toward the ceiling.',
      'Keep both hands visible inside the camera frame.',
    ],
    accentColor: '#34D399',
    glowColor: 'rgba(52, 211, 153, 0.35)',
    rare: true,
  },
  {
    id: 'double_peace',
    name: 'Double Peace',
    callout: 'DOUBLE PEACE!',
    emoji: '✌️',
    handsRequired: 2,
    difficulty: 'hard',
    points: 240,
    tip: 'Hold up peace signs with both hands',
    howToSteps: [
      'Raise index and middle fingers on both hands.',
      'Fold ring and pinky fingers down on both hands.',
      'Show both V signs clearly side by side.',
    ],
    accentColor: '#C084FC',
    glowColor: 'rgba(192, 132, 252, 0.38)',
    rare: true,
  },
  {
    id: 'double_rock',
    name: 'Double Rock',
    callout: 'METAL SHOW!',
    emoji: '🤘',
    handsRequired: 2,
    difficulty: 'hard',
    points: 280,
    tip: 'Throw Rock On horns with both hands',
    howToSteps: [
      'Raise index and pinky fingers on both hands.',
      'Keep middle and ring fingers curled down.',
      'Hold both hands high in frame.',
    ],
    accentColor: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.38)',
    rare: true,
  },
  {
    id: 'double_ok',
    name: 'Double OK',
    callout: 'SUPER PERFECT!',
    emoji: '👌',
    handsRequired: 2,
    difficulty: 'hard',
    points: 260,
    tip: 'Make OK signs with both hands at once',
    howToSteps: [
      'Touch thumb and index tip into an O on both hands.',
      'Extend your middle, ring, and pinky fingers on both hands.',
      'Keep both hands facing the webcam.',
    ],
    accentColor: '#FACC15',
    glowColor: 'rgba(250, 204, 21, 0.36)',
    rare: true,
  },
  {
    id: 'double_pointing',
    name: 'Double Aim',
    callout: 'DOUBLE AIM!',
    emoji: '👉',
    handsRequired: 2,
    difficulty: 'hard',
    points: 240,
    tip: 'Point with just your index finger on both hands',
    howToSteps: [
      'Extend only your index finger on both hands.',
      'Keep all other fingers curled in.',
      'Aim both fingers in frame at the same time.',
    ],
    accentColor: '#22D3EE',
    glowColor: 'rgba(34, 211, 238, 0.36)',
    rare: true,
  },
  {
    id: 'vulcan',
    name: 'Vulcan Salute',
    callout: 'LIVE LONG!',
    emoji: '🖖',
    handsRequired: 1,
    difficulty: 'hard',
    points: 220,
    tip: 'Split fingers into a V between middle and ring',
    howToSteps: [
      'Hold all five fingers straight up.',
      'Keep index + middle pressed together and ring + pinky pressed together.',
      'Open a wide V gap between your middle and ring fingers.',
    ],
    accentColor: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.38)',
    rare: true,
  },
  {
    id: 'ily',
    name: 'I Love You',
    callout: 'I LOVE YOU!',
    emoji: '🤟',
    handsRequired: 1,
    difficulty: 'hard',
    points: 160,
    tip: 'Extend thumb, index, and pinky; fold middle & ring',
    howToSteps: [
      'Extend your index finger and pinky straight up.',
      'Stretch your thumb wide out to the side.',
      'Keep your middle and ring fingers folded down.',
    ],
    accentColor: '#FB7185',
    glowColor: 'rgba(251, 113, 133, 0.36)',
  },
  {
    id: 'call_me',
    name: 'Call Me',
    callout: 'CALL ME!',
    emoji: '🤙',
    handsRequired: 1,
    difficulty: 'hard',
    points: 140,
    tip: 'Extend thumb and pinky; curl the middle three',
    howToSteps: [
      'Extend your thumb outward and your pinky finger out.',
      'Curl your index, middle, and ring fingers into your palm.',
      'Angle your hand slightly so both thumb and pinky are visible.',
    ],
    accentColor: '#2DD4BF',
    glowColor: 'rgba(45, 212, 191, 0.35)',
  },
  {
    id: 'finger_gun',
    name: 'Finger Gun',
    callout: 'BANG!',
    emoji: '🔫',
    handsRequired: 1,
    difficulty: 'hard',
    points: 150,
    tip: 'Point index finger out with thumb cocked upward',
    howToSteps: [
      'Extend your index finger straight out to the side or forward.',
      'Raise your thumb straight upward to form an L shape.',
      'Keep middle, ring, and pinky fingers curled in.',
    ],
    accentColor: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.36)',
  },
  {
    id: 'crossed_fingers',
    name: 'Crossed Fingers',
    callout: 'LUCKY!',
    emoji: '🤞',
    handsRequired: 1,
    difficulty: 'hard',
    points: 180,
    tip: 'Press or cross index and middle fingers together',
    howToSteps: [
      'Raise your index and middle fingers straight up.',
      'Press or cross their tips tightly together (no V gap).',
      'Fold your ring and pinky fingers down.',
    ],
    accentColor: '#A3E635',
    glowColor: 'rgba(163, 230, 53, 0.34)',
  },
  {
    id: 'three_fingers',
    name: 'Three Count',
    callout: 'THREE!',
    emoji: '3️⃣',
    handsRequired: 1,
    difficulty: 'hard',
    points: 130,
    tip: 'Hold up index, middle, and ring; curl pinky',
    howToSteps: [
      'Extend your index, middle, and ring fingers straight up.',
      'Curl your pinky finger down into your palm.',
      'Keep your thumb relaxed or tucked inward.',
    ],
    accentColor: '#818CF8',
    glowColor: 'rgba(129, 140, 248, 0.34)',
  },
  {
    id: 'four_fingers',
    name: 'Four Count',
    callout: 'FOUR!',
    emoji: '4️⃣',
    handsRequired: 1,
    difficulty: 'hard',
    points: 130,
    tip: 'Hold up 4 fingers with thumb tucked across palm',
    howToSteps: [
      'Extend your index, middle, ring, and pinky fingers up.',
      'Tuck your thumb firmly across the center of your palm.',
      'Keep the four fingers clearly separated from the tucked thumb.',
    ],
    accentColor: '#FB923C',
    glowColor: 'rgba(251, 146, 60, 0.34)',
  },
  {
    id: 'open_palm',
    name: 'Open Palm',
    callout: 'HELLO!',
    emoji: '👋',
    handsRequired: 1,
    difficulty: 'normal',
    points: 100,
    tip: 'Open all five fingers and wave gently',
    howToSteps: [
      'Spread all five fingers wide open facing the camera.',
      'Give a gentle side-to-side wave.',
      'Keep moving slightly so it stays Hello instead of Stop.',
    ],
    accentColor: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.32)',
  },
  {
    id: 'stop',
    name: 'Stop Sign',
    callout: 'STOP!',
    emoji: '🛑',
    handsRequired: 1,
    difficulty: 'hard',
    points: 140,
    tip: 'Hold an open palm steady facing camera (0.7s)',
    howToSteps: [
      'Open all five fingers flat toward the camera.',
      'Hold your hand completely still for about 0.7 seconds.',
      'Watch the red hold bar reach 100% to trigger STOP.',
    ],
    accentColor: '#EF4444',
    glowColor: 'rgba(239, 68, 68, 0.38)',
  },
  {
    id: 'fist',
    name: 'Fist',
    callout: 'FIST!',
    emoji: '✊',
    handsRequired: 1,
    difficulty: 'normal',
    points: 100,
    tip: 'Curl all fingers tightly into a fist',
    howToSteps: [
      'Curl your index, middle, ring, and pinky fingers inward.',
      'Tuck your thumb across the front (not pointing up or down).',
      'Face your knuckles or palm toward the camera.',
    ],
    accentColor: '#F97316',
    glowColor: 'rgba(249, 115, 22, 0.34)',
  },
  {
    id: 'peace',
    name: 'Peace Sign',
    callout: 'PEACE!',
    emoji: '✌️',
    handsRequired: 1,
    difficulty: 'normal',
    points: 120,
    tip: 'Raise index and middle fingers in a wide V',
    howToSteps: [
      'Extend your index and middle fingers straight up in a V shape.',
      'Fold your ring finger and pinky down into your palm.',
      'Keep a clear V gap between your index and middle fingers.',
    ],
    accentColor: '#A78BFA',
    glowColor: 'rgba(167, 139, 250, 0.35)',
  },
  {
    id: 'thumbs_up',
    name: 'Thumbs Up',
    callout: 'APPROVED!',
    emoji: '👍',
    handsRequired: 1,
    difficulty: 'normal',
    points: 100,
    tip: 'Point thumb upward with fingers curled',
    howToSteps: [
      'Curl all four fingers into a loose fist.',
      'Point your thumb straight upward.',
      'Show the side of your hand clearly to the webcam.',
    ],
    accentColor: '#10B981',
    glowColor: 'rgba(16, 185, 129, 0.34)',
  },
  {
    id: 'thumbs_down',
    name: 'Thumbs Down',
    callout: 'NOPE!',
    emoji: '👎',
    handsRequired: 1,
    difficulty: 'hard',
    points: 100,
    tip: 'Point thumb downward with fingers curled',
    howToSteps: [
      'Curl all four fingers into a loose fist.',
      'Point your thumb straight downward toward the floor.',
      'Hold steady for a brief moment to lock in.',
    ],
    accentColor: '#F43F5E',
    glowColor: 'rgba(244, 63, 94, 0.34)',
  },
  {
    id: 'pointing',
    name: 'Pointing',
    callout: 'POINTING!',
    emoji: '👉',
    handsRequired: 1,
    difficulty: 'hard',
    points: 110,
    tip: 'Extend only your index finger with thumb tucked',
    howToSteps: [
      'Extend only your index finger straight out.',
      'Keep your thumb, middle, ring, and pinky fingers folded.',
      'Move your finger around to aim the on-screen arrow.',
    ],
    accentColor: '#22D3EE',
    glowColor: 'rgba(34, 211, 238, 0.34)',
  },
  {
    id: 'ok',
    name: 'OK Sign',
    callout: 'PERFECT!',
    emoji: '👌',
    handsRequired: 1,
    difficulty: 'hard',
    points: 130,
    tip: 'Touch thumb & index tips; extend other 3 fingers',
    howToSteps: [
      'Touch the tips of your thumb and index finger to make an O.',
      'Keep your middle, ring, and pinky fingers extended straight.',
      'Angle your hand slightly toward the camera so the O is clear.',
    ],
    accentColor: '#FBBF24',
    glowColor: 'rgba(251, 191, 36, 0.34)',
  },
  {
    id: 'rock_on',
    name: 'Rock On',
    callout: 'ROCK ON!',
    emoji: '🤘',
    handsRequired: 1,
    difficulty: 'hard',
    points: 150,
    tip: 'Extend index & pinky; tuck thumb, middle & ring',
    howToSteps: [
      'Extend your index finger and pinky finger straight up.',
      'Fold your middle and ring fingers down and tuck your thumb in.',
      'Hold your palm facing forward for the concert spotlights.',
    ],
    accentColor: '#E879F9',
    glowColor: 'rgba(232, 121, 249, 0.35)',
    rare: true,
  },
  {
    id: 'pinch',
    name: 'Pinch',
    callout: 'PINCH!',
    emoji: '🤏',
    handsRequired: 1,
    difficulty: 'hard',
    points: 120,
    tip: 'Pinch thumb & index tips with other fingers curled',
    howToSteps: [
      'Pinch the tips of your thumb and index finger together.',
      'Keep your middle, ring, and pinky fingers curled down.',
      'Leave a small gap from your palm so it differs from a fist.',
    ],
    accentColor: '#60A5FA',
    glowColor: 'rgba(96, 165, 250, 0.34)',
  },
];

export const GESTURE_MAP: Record<GestureId, GestureDefinition> = GESTURE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GestureId, GestureDefinition>
);

export interface TriggeredGestureEvent {
  uid: number;
  gesture: GestureDefinition;
  timestamp: number;
  pointingAngleDeg?: number;
  pointsAwarded: number;
}

export const CHALLENGE_ROUND_SECONDS = 10;

export function pickNextChallengeGesture(
  round: number,
  previousId: GestureId | null
): GestureDefinition {
  const hardPool = GESTURE_CATALOG.filter(
    (g) => g.difficulty === 'hard' && g.id !== previousId
  );
  const allPool = GESTURE_CATALOG.filter((g) => g.id !== previousId);

  const useHardPool = round >= 2 ? Math.random() < 0.85 : Math.random() < 0.65;
  const pool = useHardPool && hardPool.length > 0 ? hardPool : allPool;
  return pool[Math.floor(Math.random() * pool.length)];
}
