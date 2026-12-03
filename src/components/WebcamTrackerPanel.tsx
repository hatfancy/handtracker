import { RefObject } from 'react';
import { Camera, Hand, RefreshCw } from 'lucide-react';
import { GestureDefinition } from '../types/gestures';

interface WebcamTrackerPanelProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayCanvasRef: RefObject<HTMLCanvasElement | null>;
  handsCount: number;
  cameraStatus: 'idle' | 'loading' | 'ready' | 'error';
  cameraError: string | null;
  currentDetected: GestureDefinition | null;
  onRetryCamera: () => void;
}

export function WebcamTrackerPanel({
  videoRef,
  overlayCanvasRef,
  handsCount,
  cameraStatus,
  cameraError,
  currentDetected,
  onRetryCamera,
}: WebcamTrackerPanelProps) {
  return (
    <section
      aria-label="Live webcam hand tracker"
      className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141B30]"
    >
      {/* Header strip */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Camera className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <span>Webcam Tracker</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300">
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
          <span className="font-mono-num font-medium">
            {handsCount === 0
              ? 'No hands'
              : handsCount === 1
              ? '1 hand detected'
              : '2 hands detected'}
          </span>
        </div>
      </div>

      {/* Video + Skeleton Overlay */}
      <div className="relative aspect-[4/3] w-full bg-[#090D1A]">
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

        {cameraStatus === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#090D1A]/85 px-4 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
            <p className="text-xs font-medium text-slate-200">
              Starting camera &amp; loading MediaPipe...
            </p>
          </div>
        )}

        {cameraStatus === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090D1A]/95 px-5 text-center">
            <p className="text-sm font-semibold text-rose-300">Camera Unavailable</p>
            <p className="text-xs leading-relaxed text-slate-400">
              {cameraError || 'Please allow webcam access in your browser to play Gesture Party.'}
            </p>
            <button
              type="button"
              onClick={onRetryCamera}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Camera</span>
            </button>
          </div>
        )}

        {cameraStatus === 'ready' && handsCount === 0 && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg bg-slate-950/80 px-3 py-2 text-center backdrop-blur-xs">
            <p className="text-xs font-medium text-amber-200">
              Cannot see your hands yet — move into frame
            </p>
          </div>
        )}
      </div>

      {/* Live detected readout footer */}
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs">
        <span className="text-slate-400">Detected now</span>
        <span className="font-semibold text-slate-100">
          {currentDetected ? (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true">{currentDetected.emoji}</span>
              <span style={{ color: currentDetected.accentColor }}>{currentDetected.name}</span>
            </span>
          ) : (
            <span className="text-slate-500">Waiting for gesture</span>
          )}
        </span>
      </div>
    </section>
  );
}
