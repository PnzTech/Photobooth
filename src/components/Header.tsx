/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sun, Moon, Camera, Settings, Layers, AppWindow } from 'lucide-react';
import { SessionState, AppMode, LayoutType } from '../types';

interface HeaderProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sessionState: SessionState;
  appMode: AppMode;
  activeSlotIndex: number;
  totalSlots: number;
  selectedLayoutName: string;
}

export function Header({
  theme,
  toggleTheme,
  sessionState,
  appMode,
  activeSlotIndex,
  totalSlots,
  selectedLayoutName
}: HeaderProps) {
  // Translate session state to elegant badge descriptors
  const getSessionStateDescriptor = () => {
    switch (sessionState) {
      case 'idle':
        return { text: 'STUDIO SIAP', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' };
      case 'preparing':
        return { text: 'SIAP-SIAP', color: 'bg-amber-500/10 text-amber-500 border-amber-500/30' };
      case 'countdown':
        return { text: 'HITUNG MUNDUR', color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30 animate-pulse' };
      case 'capturing':
        return { text: 'SHUTTER AKTIF', color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' };
      case 'editing':
        return { text: 'PERCANTIK FOTO', color: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/30' };
      case 'previewing':
        return { text: 'PRATINJAU', color: 'bg-violet-500/10 text-violet-500 border-violet-500/20' };
      case 'completed':
        return { text: 'SELESAI', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
      default:
        return { text: 'BOOTH ONLINE', color: 'bg-slate-500/10 text-slate-500 border-slate-500/20' };
    }
  };

  const badge = getSessionStateDescriptor();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border-color)] bg-[var(--bg-color)]/90 backdrop-blur-md smooth-all">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        
        {/* Left: Branding Identity */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--text-main)] text-[var(--bg-color)] transition-transform duration-300 hover:rotate-12">
            <Camera size={18} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-space-grotesk text-xl font-bold tracking-tight text-[var(--text-main)]">
              Pnz<span className="text-[var(--text-main)] font-light">Tech</span>
            </h1>
            <p className="hidden text-[10px] font-mono tracking-wider text-[var(--text-muted)] sm:block">
              SYS_V2.6.5 • PORTRAIT LAB
            </p>
          </div>
        </div>

        {/* Center: Active Session Workspace Status */}
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide ${badge.color}`}>
            <span className="relative flex h-2 w-2">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${sessionState === 'countdown' || sessionState === 'capturing' ? 'animate-ping bg-rose-400' : 'bg-current'}`}></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-current"></span>
            </span>
            {badge.text}
          </div>

          {sessionState === 'countdown' || sessionState === 'capturing' ? (
            <div className="font-space-grotesk text-xs text-[var(--text-main)] font-bold bg-[var(--panel-color)] px-2.5 py-1 rounded-md border border-[var(--border-color)]">
              {selectedLayoutName.toUpperCase()} — FOTO {activeSlotIndex + 1}/{totalSlots}
            </div>
          ) : (
            <div className="hidden items-center gap-1 text-xs text-[var(--text-muted)] lg:flex">
              <AppWindow size={14} />
              <span>Mode: <strong className="text-[var(--text-main)] capitalize">{appMode === 'photo' ? 'Foto' : appMode === 'gif' ? 'GIF' : 'Boomerang'}</strong></span>
            </div>
          )}
        </div>

        {/* Right: Theme and Option Triggers */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--panel-color)] text-[var(--text-main)] transition-colors duration-200 hover:bg-[var(--border-color)]"
            title="Ubah Tema Terang/Gelap"
            id="theme-toggle"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>

      </div>
    </header>
  );
}
