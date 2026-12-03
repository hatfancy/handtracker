import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { GestureId } from '../types/gestures';

export interface ParticleBurstHandle {
  emitForGesture: (gesture: GestureId) => void;
  clear: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  rotation: number;
  vRot: number;
  kind: 'circle' | 'star' | 'confetti' | 'emoji' | 'ring';
  emoji?: string;
  maxRadius?: number;
}

const CONFETTI_COLORS = ['#FBBF24', '#FB7185', '#38BDF8', '#34D399', '#A78BFA', '#F97316'];

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerR: number, innerR: number) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerR);
  ctx.closePath();
}

export const ParticleStageCanvas = forwardRef<ParticleBurstHandle, { className?: string }>(
  function ParticleStageCanvas({ className = '' }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number | null>(null);

    useImperativeHandle(ref, () => ({
      clear() {
        particlesRef.current = [];
      },
      emitForGesture(gesture: GestureId) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.width / (window.devicePixelRatio || 1);
        const h = canvas.height / (window.devicePixelRatio || 1);
        const cx = w * 0.5;
        const cy = h * 0.46;

        const addRing = (color: string, maxRadius = 240) => {
          particlesRef.current.push({
            x: cx,
            y: cy,
            vx: 0,
            vy: 0,
            size: 20,
            maxRadius,
            color,
            alpha: 0.9,
            decay: 0.032,
            gravity: 0,
            drag: 1,
            rotation: 0,
            vRot: 0,
            kind: 'ring',
          });
        };

        const addBurst = (count: number, colors: string[], kind: Particle['kind'], speed = 10, gravity = 0.22) => {
          for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
            const vel = speed * (0.45 + Math.random() * 0.85);
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * 24,
              y: cy + (Math.random() - 0.5) * 24,
              vx: Math.cos(angle) * vel,
              vy: Math.sin(angle) * vel - 2,
              size: kind === 'confetti' ? 7 + Math.random() * 6 : 5 + Math.random() * 7,
              color: colors[Math.floor(Math.random() * colors.length)],
              alpha: 1,
              decay: 0.012 + Math.random() * 0.01,
              gravity,
              drag: 0.975,
              rotation: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 0.22,
              kind,
            });
          }
        };

        const addFloatingEmojis = (emojis: string[], count: number, spreadX = 240) => {
          for (let i = 0; i < count; i++) {
            particlesRef.current.push({
              x: cx + (Math.random() - 0.5) * spreadX,
              y: cy + (Math.random() - 0.5) * 80,
              vx: (Math.random() - 0.5) * 4.5,
              vy: -3.2 - Math.random() * 4.2,
              size: 22 + Math.random() * 14,
              color: '#ffffff',
              alpha: 1,
              decay: 0.011 + Math.random() * 0.006,
              gravity: -0.02,
              drag: 0.99,
              rotation: (Math.random() - 0.5) * 0.4,
              vRot: (Math.random() - 0.5) * 0.04,
              kind: 'emoji',
              emoji: emojis[Math.floor(Math.random() * emojis.length)],
            });
          }
        };

        switch (gesture) {
          case 'clap':
            addRing('#FBBF24', 280);
            addBurst(28, ['#FBBF24', '#FDE047', '#FB923C', '#FFFFFF'], 'star', 12, 0.16);
            addBurst(32, CONFETTI_COLORS, 'confetti', 13, 0.25);
            addFloatingEmojis(['⭐', '✨', '👏'], 8, 220);
            break;

          case 'heart_hands':
            addRing('#FB7185', 290);
            addBurst(40, ['#FB7185', '#F43F5E', '#FDA4AF', '#FBBF24'], 'confetti', 11, 0.15);
            addFloatingEmojis(['❤️', '💖', '💕', '🫶'], 14, 340);
            break;

          case 'double_thumbs_up':
            addRing('#34D399', 300);
            addBurst(60, CONFETTI_COLORS, 'confetti', 14, 0.22);
            addBurst(20, ['#34D399', '#FBBF24'], 'star', 11, 0.15);
            addFloatingEmojis(['🎉', '👍', '✨', '🔥'], 12, 300);
            break;

          case 'peace':
            addRing('#A78BFA', 220);
            addBurst(45, CONFETTI_COLORS, 'confetti', 11, 0.22);
            addFloatingEmojis(['✌️', '🌈', '✨'], 7, 220);
            break;

          case 'rock_on':
            addRing('#E879F9', 260);
            addBurst(30, ['#E879F9', '#38BDF8', '#FBBF24', '#FFFFFF'], 'star', 13, 0.12);
            addFloatingEmojis(['🤘', '⚡', '🎸', '🔥'], 9, 260);
            break;

          case 'fist':
            addRing('#F97316', 250);
            addBurst(24, ['#F97316', '#FBBF24', '#EF4444'], 'circle', 13, 0.18);
            addFloatingEmojis(['💥', '✊'], 5, 160);
            break;

          case 'open_palm':
            addRing('#38BDF8', 210);
            addBurst(22, ['#38BDF8', '#7DD3FC', '#BAE6FD', '#FBBF24'], 'circle', 8, 0.08);
            addFloatingEmojis(['👋', '✨'], 6, 200);
            break;

          case 'stop':
            addRing('#EF4444', 270);
            addBurst(20, ['#EF4444', '#FCA5A5', '#FFFFFF'], 'circle', 9, 0.05);
            break;

          case 'thumbs_up':
            addRing('#10B981', 210);
            addBurst(22, ['#10B981', '#34D399', '#A7F3D0', '#FBBF24'], 'star', 9, 0.12);
            addFloatingEmojis(['👍', '⭐'], 6, 180);
            break;

          case 'thumbs_down':
            addRing('#F43F5E', 190);
            addBurst(16, ['#F43F5E', '#FB7185', '#94A3B8'], 'circle', 7, 0.35);
            addFloatingEmojis(['👎'], 4, 140);
            break;

          case 'pointing':
            addRing('#22D3EE', 180);
            addBurst(18, ['#22D3EE', '#67E8F9', '#FFFFFF'], 'star', 9, 0.06);
            break;

          case 'ok':
            addRing('#FBBF24', 220);
            addBurst(24, ['#FBBF24', '#FDE68A', '#34D399'], 'star', 10, 0.12);
            addFloatingEmojis(['👌', '✨'], 6, 180);
            break;

          case 'pinch':
            addRing('#60A5FA', 150);
            addBurst(16, ['#60A5FA', '#93C5FD', '#FFFFFF'], 'circle', 7, 0.1);
            addFloatingEmojis(['🤏'], 4, 120);
            break;

          case 'vulcan':
            addRing('#38BDF8', 260);
            addBurst(32, ['#38BDF8', '#A78BFA', '#FFFFFF'], 'star', 11, 0.08);
            addFloatingEmojis(['🖖', '✨', '🚀'], 8, 240);
            break;

          case 'ily':
            addRing('#FB7185', 240);
            addBurst(30, ['#FB7185', '#FBBF24', '#FDA4AF'], 'confetti', 11, 0.15);
            addFloatingEmojis(['🤟', '❤️', '✨'], 8, 220);
            break;

          case 'call_me':
            addRing('#2DD4BF', 220);
            addBurst(24, ['#2DD4BF', '#5EEAD4', '#FBBF24'], 'star', 10, 0.14);
            addFloatingEmojis(['🤙', '📱'], 6, 180);
            break;

          case 'finger_gun':
            addRing('#F59E0B', 230);
            addBurst(26, ['#F59E0B', '#FDE047', '#FFFFFF'], 'star', 14, 0.1);
            addFloatingEmojis(['💥', '⚡'], 6, 200);
            break;

          case 'crossed_fingers':
            addRing('#A3E635', 220);
            addBurst(26, ['#A3E635', '#FDE047', '#34D399'], 'star', 10, 0.14);
            addFloatingEmojis(['🤞', '🍀', '✨'], 7, 200);
            break;

          case 'three_fingers':
            addRing('#818CF8', 200);
            addBurst(21, ['#818CF8', '#C7D2FE', '#38BDF8'], 'circle', 9, 0.12);
            addFloatingEmojis(['3️⃣', '✨'], 5, 160);
            break;

          case 'four_fingers':
            addRing('#FB923C', 200);
            addBurst(24, ['#FB923C', '#FDBA74', '#FBBF24'], 'circle', 9, 0.12);
            addFloatingEmojis(['4️⃣', '✨'], 5, 160);
            break;

          case 'fist_bump':
            addRing('#F97316', 290);
            addBurst(36, ['#F97316', '#FBBF24', '#EF4444', '#FFFFFF'], 'star', 14, 0.16);
            addFloatingEmojis(['🤜', '🤛', '💥'], 8, 220);
            break;

          case 'double_peace':
            addRing('#C084FC', 270);
            addBurst(50, CONFETTI_COLORS, 'confetti', 13, 0.2);
            addFloatingEmojis(['✌️', '🌈', '✨'], 10, 260);
            break;

          case 'double_rock':
            addRing('#F472B6', 290);
            addBurst(40, ['#F472B6', '#E879F9', '#38BDF8', '#FBBF24'], 'star', 14, 0.12);
            addFloatingEmojis(['🤘', '⚡', '🔥', '🎸'], 12, 280);
            break;

          case 'double_ok':
            addRing('#FACC15', 270);
            addBurst(42, ['#FACC15', '#34D399', '#38BDF8', '#FFFFFF'], 'confetti', 12, 0.18);
            addFloatingEmojis(['👌', '⭐', '✨'], 10, 260);
            break;

          case 'double_pointing':
            addRing('#22D3EE', 260);
            addBurst(32, ['#22D3EE', '#67E8F9', '#FFFFFF'], 'star', 12, 0.08);
            addFloatingEmojis(['👉', '👈', '⚡'], 8, 220);
            break;
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const parent = canvas.parentElement;
        if (!parent) return;
        const dpr = window.devicePixelRatio || 1;
        const rect = parent.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      const observer = new ResizeObserver(resize);
      if (canvas.parentElement) observer.observe(canvas.parentElement);

      const tick = () => {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;
        ctx.clearRect(0, 0, w, h);

        const list = particlesRef.current;
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];

          if (p.kind === 'ring') {
            p.size += ((p.maxRadius || 240) - p.size) * 0.14;
            p.alpha -= p.decay;
            if (p.alpha <= 0.01) {
              list.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            continue;
          }

          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vRot;
          p.alpha -= p.decay;

          if (p.alpha <= 0.01) {
            list.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);

          if (p.kind === 'emoji' && p.emoji) {
            ctx.font = `${Math.round(p.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.emoji, 0, 0);
          } else if (p.kind === 'confetti') {
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.52);
          } else if (p.kind === 'star') {
            ctx.fillStyle = p.color;
            drawStar(ctx, 0, 0, 5, p.size, p.size * 0.45);
            ctx.fill();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);

      return () => {
        observer.disconnect();
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      />
    );
  }
);
