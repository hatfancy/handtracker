import { useState } from 'react';
import { GESTURE_CATALOG, GestureId } from '../types/gestures';

interface GestureGuidePanelProps {
  currentGesture: GestureId | null;
  performedCounts: Partial<Record<GestureId, number>>;
}

export function GestureGuidePanel({
  currentGesture,
  performedCounts,
}: GestureGuidePanelProps) {
  const [filter, setFilter] = useState<'all' | '1h' | '2h'>('all');

  const items = GESTURE_CATALOG.filter((g) => {
    if (filter === '1h') return g.handsRequired === 1;
    if (filter === '2h') return g.handsRequired === 2;
    return true;
  });

  const discoveredCount = GESTURE_CATALOG.filter((g) => (performedCounts[g.id] ?? 0) > 0).length;

  return (
    <section
      aria-label="Hand gesture guide"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141B30]"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-100">Gesture Guide</h3>
          <p className="text-xs text-slate-400">
            <span className="font-mono-num">{discoveredCount}/{GESTURE_CATALOG.length}</span>{' '}
            performed
          </p>
        </div>

        {/* Interactive segmented filter */}
        <div className="flex items-center gap-1 rounded-lg bg-[#0B1020] p-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              filter === 'all'
                ? 'bg-[#1F2A48] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('1h')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              filter === '1h'
                ? 'bg-[#1F2A48] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1-Hand
          </button>
          <button
            type="button"
            onClick={() => setFilter('2h')}
            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              filter === '2h'
                ? 'bg-[#1F2A48] text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2-Hand
          </button>
        </div>
      </div>

      <ul className="arcade-scroll flex-1 divide-y divide-white/5 overflow-y-auto px-2 py-1">
        {items.map((gesture) => {
          const isCurrent = currentGesture === gesture.id;
          const count = performedCounts[gesture.id] ?? 0;

          return (
            <li
              key={gesture.id}
              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 text-2xl select-none" aria-hidden="true">
                  {gesture.emoji}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                    <span className="truncate">{gesture.name}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="font-mono-num shrink-0 text-amber-400">+{gesture.points}</span>
                  </div>
                  <p className="truncate text-xs text-slate-400">{gesture.tip}</p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="font-mono-num text-xs text-slate-400">
                  {count > 0 ? `${count}x` : `${gesture.handsRequired}H`}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
