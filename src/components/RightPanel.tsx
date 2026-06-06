/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FilterSettings, BackgroundSettings, EditorLayer, CapturedSlot } from '../types';
import { FRAME_COLORS } from '../constants';
import {
  Sparkles,
  Layers,
  RefreshCw,
  ArrowUpDown
} from 'lucide-react';

interface RightPanelProps {
  filters: FilterSettings;
  setFilters: (filt: FilterSettings) => void;
  bgSettings: BackgroundSettings;
  setBgSettings: (bg: BackgroundSettings) => void;
  editorLayers: EditorLayer[];
  selectedLayerId: string | null;
  setSelectedLayerId: (id: string | null) => void;
  updateSelectedLayerProps: (updater: (l: EditorLayer) => EditorLayer) => void;
  removeSelectedLayer: () => void;
  onAddTextLayer: (str: string, font: string, color: string) => void;
  capturedSlots: CapturedSlot[];
  swapSlots: (i1: number, i2: number) => void;
  triggerRetakeSlot: (idx: number) => void;
  resetAllAdjustments: () => void;
  frameStyleId: string;
  setFrameStyleId: (id: string) => void;
  watermarkText: string;
  setWatermarkText: (str: string) => void;
  
  // Custom Roundness support
  photoCornerRoundness: number;
  setPhotoCornerRoundness: (v: number) => void;
}

export function RightPanel({
  filters,
  setFilters,
  bgSettings,
  setBgSettings,
  editorLayers,
  selectedLayerId,
  setSelectedLayerId,
  updateSelectedLayerProps,
  removeSelectedLayer,
  onAddTextLayer,
  capturedSlots,
  swapSlots,
  triggerRetakeSlot,
  resetAllAdjustments,
  frameStyleId,
  setFrameStyleId,
  watermarkText,
  setWatermarkText,
  
  photoCornerRoundness,
  setPhotoCornerRoundness
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<'framing' | 'slots'>('framing');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Drag and drop event handlers
  const handleDragStart = (idx: number) => {
    setDraggedIndex(idx);
  };

  const handleDragOver = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIdx) return;
    swapSlots(draggedIndex, targetIdx);
    setDraggedIndex(targetIdx);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Renders visual representations of the customizable frame motifs/patterns
  const renderMotifPreview = (motifType: string, bg: string, colors?: string[]) => {
    const primaryColor = colors?.[0] || '#FFFFFF';
    const secondaryColor = colors?.[1] || '#000000';
    
    switch (motifType) {
      case 'polka-dot':
      case 'polka-dot-mint':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden flex flex-wrap gap-[5px] p-1.5"
            style={{ backgroundColor: bg }}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            ))}
          </div>
        );
      case 'cosmic-stars':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-slate-950 p-1 flex items-center justify-center"
          >
            <div className="absolute top-1 left-2 text-[6px] animate-pulse" style={{ color: primaryColor }}>✦</div>
            <div className="absolute bottom-1 right-2 text-[7px]" style={{ color: secondaryColor }}>★</div>
            <div className="text-[5px] text-white">★</div>
          </div>
        );
      case 'vaporwave-grid':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-indigo-950 flex flex-col justify-between p-0.5"
          >
            <div className="w-full h-px opacity-70" style={{ backgroundColor: primaryColor }} />
            <div className="w-full h-px opacity-80" style={{ backgroundColor: secondaryColor }} />
            <div className="w-full h-px opacity-50" style={{ backgroundColor: primaryColor }} />
            <div className="w-full h-px opacity-60" style={{ backgroundColor: secondaryColor }} />
          </div>
        );
      case 'chessboard':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden grid grid-cols-2"
          >
            <div className="bg-zinc-900" />
            <div className="bg-zinc-100" />
            <div className="bg-zinc-100" />
            <div className="bg-zinc-900" />
          </div>
        );
      case 'marble':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-slate-100 flex items-center justify-center p-0.5"
          >
            <svg className="w-full h-full stroke-slate-400 stroke-[1.2px] fill-none" viewBox="0 0 24 24">
              <path d="M0,4 Q10,12 24,6 M0,18 Q12,10 24,20" />
            </svg>
          </div>
        );
      case 'sweetheart':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-rose-50 flex items-center justify-center text-xs"
          >
            <span style={{ color: secondaryColor }}>♥</span>
            <span className="text-[8px] absolute top-1.5 right-1.5" style={{ color: primaryColor }}>♥</span>
          </div>
        );
      case 'cheetah':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-amber-200 flex flex-wrap gap-[3px] p-1 justify-center"
          >
            <div className="w-2 h-2 rounded-full border border-amber-900 bg-amber-700" />
            <div className="w-2 h-2 rounded-full border border-amber-900 bg-amber-800" />
            <div className="w-2 h-2 rounded-full border border-amber-950 bg-amber-900" />
          </div>
        );
      case 'daisy':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-emerald-100 flex items-center justify-center"
          >
            <div className="w-2 h-2 rounded-full bg-yellow-400 border border-white" />
          </div>
        );
      case 'golden-stripes':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-zinc-950 flex flex-col rotate-45 gap-1.5 p-1 scale-125"
          >
            <div className="w-full h-0.5" style={{ backgroundColor: primaryColor }} />
            <div className="w-full h-0.5" style={{ backgroundColor: secondaryColor }} />
          </div>
        );
      case 'cherry-blossom':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-rose-50 flex items-center justify-center text-xs"
          >
            🌸
          </div>
        );
      case 'retro-wave':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-indigo-950 flex items-center justify-center text-[10px]"
            style={{ color: primaryColor }}
          >
            ▲▼
          </div>
        );
      case 'vintage-stars':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-orange-50 flex items-center justify-center text-xs"
            style={{ color: primaryColor }}
          >
            ✦
          </div>
        );
      case 'zebra':
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner relative overflow-hidden bg-white flex flex-col justify-between"
          >
            <div className="w-full h-1.5 bg-black" />
            <div className="w-full h-1 bg-white" />
            <div className="w-full h-1.5 bg-black" />
            <div className="w-full h-1 bg-white" />
            <div className="w-full h-1.5 bg-black" />
          </div>
        );
      default:
        return (
          <div 
            className="h-10 w-10 rounded-xl border border-black/15 shadow-inner"
            style={{ backgroundColor: bg }}
          />
        );
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--panel-color)] text-[var(--text-main)] overflow-y-auto custom-scrollbar smooth-all border-l border-[var(--border-color)]">
      
      {/* Sidebar Tabs */}
      <div className="grid grid-cols-2 border-b border-[var(--border-color)] text-xs font-semibold uppercase tracking-wider text-center bg-[var(--bg-color)] sticky top-0 z-10">
        <button
          onClick={() => setActiveTab('framing')}
          className={`flex flex-col items-center gap-1.5 py-4 transition-colors ${
            activeTab === 'framing'
              ? 'border-b-2 border-[var(--text-main)] text-[var(--text-main)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
          }`}
        >
          <Sparkles size={14} />
          <span className="text-[10px] tracking-widest uppercase">Pilihan Bingkai Motif</span>
        </button>
        <button
          onClick={() => setActiveTab('slots')}
          className={`flex flex-col items-center gap-1.5 py-4 transition-colors ${
            activeTab === 'slots'
              ? 'border-b-2 border-[var(--text-main)] text-[var(--text-main)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
          }`}
        >
          <Layers size={14} />
          <span className="text-[10px] tracking-widest uppercase">Urutan Foto</span>
        </button>
      </div>

      <div className="flex-grow p-4 md:p-6 flex flex-col gap-6">

        {/* ==================== TAB 1: RETRO FRAMING MOTIFS ==================== */}
        {activeTab === 'framing' && (
          <div className="flex flex-col gap-5">
            <div className="border-b border-[var(--border-color)] pb-2 bg-transparent">
              <h3 className="font-space-grotesk text-xs uppercase tracking-wider text-[var(--text-main)] font-semibold">Desain &amp; Motif Bingkai</h3>
              <p className="text-[10px] text-[var(--text-muted)]">Pilih motif kustom premium untuk kertas foto cetak Anda</p>
            </div>

            {/* Frame options list */}
            <div className="flex flex-col gap-2.5">
              {FRAME_COLORS.map((frame) => {
                const isSelected = frameStyleId === frame.id;
                return (
                  <button
                    key={frame.id}
                    onClick={() => setFrameStyleId(frame.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 border-[var(--border-color)] bg-[var(--bg-color)]/60 text-left transition-all duration-300 ${
                      isSelected
                        ? 'border-2 border-[var(--text-main)] bg-[var(--bg-color)] scale-[1.01] shadow-md'
                        : 'hover:border-slate-400 hover:bg-[var(--bg-color)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {renderMotifPreview(frame.motifType, frame.bg, frame.motifColors)}
                      <div>
                        <h4 className="text-xs font-bold text-[var(--text-main)]" style={{ color: isSelected ? 'var(--text-main)' : 'inherit' }}>
                          {frame.name}
                        </h4>
                        <p className="text-[9px] text-[var(--text-muted)] font-mono uppercase">
                          Gaya: {frame.motifType} • Teks: {frame.text}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="h-2.5 w-2.5 rounded-full bg-[var(--text-main)]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Kelengkungan Sudut Foto Adjuster Panel */}
            <div className="flex flex-col gap-3.5 mt-2 bg-[var(--bg-color)]/40 p-4 rounded-xl border border-[var(--border-color)]">
              <div className="border-b border-[var(--border-color)] pb-1.5 flex items-center justify-between bg-transparent">
                <h4 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wide">Ketajaman Sudut Foto</h4>
                <span className="text-[9px] font-mono select-none bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-bold">Kustom</span>
              </div>
              
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center bg-transparent">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-main)]">Kelengkungan: {photoCornerRoundness}px</label>
                  {photoCornerRoundness > 0 && (
                    <button onClick={() => setPhotoCornerRoundness(0)} className="text-[9px] font-bold text-rose-500 hover:underline">Tajamkan</button>
                  )}
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  step="1"
                  value={photoCornerRoundness}
                  onChange={e => setPhotoCornerRoundness(Number(e.target.value))}
                  className="w-full accent-[var(--text-main)] bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none h-1.5 cursor-pointer mt-1"
                />
                <div className="flex justify-between text-[8px] text-[var(--text-muted)] font-mono">
                  <span>TAJAM (0px)</span>
                  <span>SEDANG (20px)</span>
                  <span>BULAT (40px)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: PHOTO SLOTS STACK ==================== */}
        {activeTab === 'slots' && (
          <div className="flex flex-col gap-4">
            <div className="border-b border-[var(--border-color)] pb-2 bg-transparent">
              <h3 className="font-space-grotesk text-xs uppercase tracking-wider text-[var(--text-main)] font-semibold">Atur Urutan &amp; Foto Ulang</h3>
              <p className="text-[10px] text-[var(--text-muted)]">Geser baris untuk menukar urutan bingkai kolase cetak</p>
            </div>

            <div className="flex flex-col gap-2">
              {capturedSlots.map((slot, index) => (
                <div
                  key={slot.id}
                  draggable={slot.image !== null}
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`group flex items-center justify-between rounded-xl border p-3 bg-[var(--bg-color)] cursor-grab select-none transition-all duration-300 ${
                    draggedIndex === index
                      ? 'border-[var(--text-main)] opacity-50 bg-[var(--panel-color)] scale-[0.98]'
                      : 'border-[var(--border-color)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--panel-color)] text-[10px] font-bold font-mono">
                      {index + 1}
                    </div>
                    
                    {slot.image ? (
                      <div className="relative h-12 w-12 rounded-lg border border-[var(--border-color)] overflow-hidden bg-black flex items-center justify-center">
                        <img src={slot.image} className="h-full w-full object-cover" alt="slot preview" />
                      </div>
                    ) : (
                      <div className="h-12 w-12 rounded-lg border border-dashed border-[var(--border-color)] flex items-center justify-center text-[9px] text-[var(--text-muted)] font-mono uppercase bg-[var(--panel-color)] text-center">
                        Kosong
                      </div>
                    )}

                    <div>
                      <h4 className="text-xs font-bold text-[var(--text-main)]">Bingkai Foto {index + 1}</h4>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {slot.image ? 'Tahan & geser untuk atur ulang' : 'Tekan tombol ambil untuk mengisi'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => triggerRetakeSlot(index)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--panel-color)] text-[var(--text-main)] shadow-sm hover:bg-[var(--border-color)] active:scale-95 transition-transform"
                      title="Ambil ulang foto"
                    >
                      <RefreshCw size={12} className="text-[var(--text-muted)] hover:text-[var(--text-main)]" />
                    </button>
                    {slot.image && (
                      <div className="cursor-row-resize p-1 text-[var(--text-muted)] hover:text-[var(--text-main)]">
                        <ArrowUpDown size={14} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
