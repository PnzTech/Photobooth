/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppMode, LayoutType } from '../types';
import { LAYOUTS } from '../constants';
import { Clock, LayoutGrid } from 'lucide-react';

interface LeftPanelProps {
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  selectedLayoutId: LayoutType;
  setSelectedLayoutId: (id: LayoutType) => void;
  countdownDuration: number;
  setCountdownDuration: (dur: number) => void;
  onAddSticker: (emoji: string) => void;
  disabled: boolean;
}

export function LeftPanel({
  appMode,
  setAppMode,
  selectedLayoutId,
  setSelectedLayoutId,
  countdownDuration,
  setCountdownDuration,
  onAddSticker,
  disabled
}: LeftPanelProps) {
  // Renders a miniature layout grid visualization inside the selecting card
  const renderMicroLayout = (id: LayoutType) => {
    switch (id) {
      case 'single':
        return (
          <div className="flex aspect-[4/5] w-6 items-center justify-center rounded bg-slate-300 dark:bg-slate-700">
            <div className="h-[80%] w-[85%] rounded-[2px] bg-slate-100 dark:bg-slate-800" />
          </div>
        );
      case 'two-photos':
        return (
          <div className="flex aspect-[4/6] w-6 flex-col gap-[3px] p-[2px] rounded bg-slate-300 dark:bg-slate-700">
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
          </div>
        );
      case 'four-grid':
        return (
          <div className="grid aspect-square w-6 grid-cols-2 gap-[3px] p-[2px] rounded bg-slate-300 dark:bg-slate-700">
            <div className="rounded-[1.5px] bg-slate-100 dark:bg-slate-800" />
            <div className="rounded-[1.5px] bg-slate-100 dark:bg-slate-800" />
            <div className="rounded-[1.5px] bg-slate-100 dark:bg-slate-800" />
            <div className="rounded-[1.5px] bg-slate-100 dark:bg-slate-800" />
          </div>
        );
      case 'four-strip':
        return (
          <div className="flex aspect-[2/7] h-10 flex-col gap-[2px] p-[2px] rounded bg-slate-300 dark:bg-slate-700">
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
            <div className="flex-1 rounded-[1px] bg-slate-100 dark:bg-slate-800" />
          </div>
        );
      case 'six-strip':
        return (
          <div className="grid aspect-[3/5] w-6 grid-cols-2 gap-[2px] p-[2px] rounded bg-slate-300 dark:bg-slate-700">
            {Array.from({ length: 6 }).map((_, i) => (
               <div key={i} className="rounded-[1px] bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-full flex-col gap-6 p-4 md:p-6 bg-[var(--panel-color)] text-[var(--text-main)] overflow-y-auto custom-scrollbar smooth-all border-r border-[var(--border-color)]">
      
      {/* SECTION 1: Photo Layout Templates */}
      <div className="flex flex-col gap-3">
        <div className="flex items-between justify-between border-b border-[var(--border-color)] pb-2">
          <div className="flex items-center gap-2">
            <LayoutGrid size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-space-grotesk text-sm font-semibold uppercase tracking-wider text-[var(--text-main)]">Templat Cetak</h2>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {LAYOUTS.map((layout) => {
            const isSelected = selectedLayoutId === layout.id;
            return (
              <button
                key={layout.id}
                disabled={disabled}
                onClick={() => setSelectedLayoutId(layout.id)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all duration-300 ${
                  isSelected
                    ? 'border-[var(--text-main)] bg-[var(--bg-color)] shadow-sm'
                    : 'border-[var(--border-color)] bg-[var(--bg-color)]/60 hover:border-[var(--text-muted)] hover:bg-[var(--bg-color)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {renderMicroLayout(layout.id)}
                  <div>
                    <h3 className="font-sans text-xs font-semibold text-[var(--text-main)]">{layout.name}</h3>
                    <p className="text-[10px] text-[var(--text-muted)]">{layout.slots} bingkai • Cetak {layout.width}:{layout.height}</p>
                  </div>
                </div>
                {isSelected && (
                  <span className="h-2 w-2 rounded-full bg-[var(--text-main)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: Session Countdown Speed pill */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 border-b border(--border-color) pb-2">
          <Clock size={16} className="text-[var(--text-muted)]" />
          <h2 className="font-space-grotesk text-sm font-semibold uppercase tracking-wider">Hitung Mundur</h2>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 3, 5, 10].map((dur) => (
            <button
               key={dur}
               disabled={disabled}
               onClick={() => setCountdownDuration(dur)}
               className={`rounded-lg border py-2 text-[10px] font-bold transition-all duration-300 ${
                 countdownDuration === dur
                   ? 'border-[var(--text-main)] bg-[var(--text-main)] text-[var(--bg-color)]'
                   : 'border-[var(--border-color)] bg-[var(--bg-color)] hover:border-[var(--text-muted)]'
               }`}
            >
              {dur === 0 ? 'Instan' : `${dur}s`}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
