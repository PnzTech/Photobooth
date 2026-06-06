/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GalleryItem, AppMode } from '../types';
import { Download, QrCode, Play, Trash2, Video, Sparkles, FolderHeart } from 'lucide-react';

interface FooterProps {
  galleryItems: GalleryItem[];
  setGalleryItems: React.Dispatch<React.SetStateAction<GalleryItem[]>>;
  gifDelay: number;
  setGifDelay: (ms: number) => void;
  appMode: AppMode;
  onCompileAndDownload: () => void;
  isProcessing: boolean;
}

export function Footer({
  galleryItems,
  setGalleryItems,
  appMode,
  onCompileAndDownload,
  isProcessing
}: Omit<FooterProps, 'gifDelay' | 'setGifDelay'>) {
  // Local state for tracking compile progress
  const [compileProgress, setCompileProgress] = useState<number>(0);

  const deleteGalleryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setGalleryItems(prev => prev.filter(item => item.id !== id));
  };

  // Helper to trigger browser downloads of high-res image
  const downloadLocalAsset = (dataUrl: string, timestamp: string) => {
    const link = document.createElement('a');
    link.download = `pnztech-${timestamp.replace(':', '-')}.jpg`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <footer className="w-full border-t border-[var(--border-color)] bg-[var(--panel-color)] px-6 py-6 smooth-all">
      <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        
        {/* Module B: Real-time Horizontal Gallery Scroll track */}
        <div className="flex flex-col gap-2 overflow-hidden h-full">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-1.5 mb-1">
            <h4 className="text-xs font-semibold text-[var(--text-main)] uppercase tracking-wider flex items-center gap-1.5">
              <FolderHeart size={14} className="text-emerald-500" /> Koleksi Roll Film
            </h4>
            <span className="text-[10px] font-mono text-[var(--text-muted)] font-bold">
              {galleryItems.length} ekspor
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar h-20 items-center">
            {galleryItems.length === 0 ? (
              <div className="flex w-full h-full items-center justify-center border border-dashed border-[var(--border-color)] rounded-lg text-[10px] uppercase font-mono text-[var(--text-muted)] p-2 text-center leading-tight">
                Kolase foto yang Anda selesaikan akan muncul di sini
              </div>
            ) : (
              galleryItems.map((item) => (
                <div
                  key={item.id}
                  className="relative h-16 w-14 shrink-0 rounded-md border border-[var(--border-color)] overflow-hidden group/item cursor-pointer shadow-sm hover:scale-105 transition-all duration-300 bg-white"
                  onClick={() => downloadLocalAsset(item.thumbnail, item.timestamp)}
                >
                  <img src={item.thumbnail} className="h-full w-full object-cover" alt="Exported roll" />
                  
                  {/* Quick hovering triggers */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/item:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadLocalAsset(item.thumbnail, item.timestamp);
                      }}
                      className="p-1 hover:text-emerald-400 bg-black/20 rounded"
                    >
                      <Download size={11} />
                    </button>
                    <button
                      onClick={(e) => deleteGalleryItem(item.id, e)}
                      className="p-1 hover:text-rose-500 bg-black/10 rounded"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Module C: High Contrast Master Shutter Develop activator */}
        <div className="flex flex-col gap-3">
          {isProcessing ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-[var(--text-main)] flex items-center gap-1.5">
                  <Sparkles size={13} className="text-cyan-500 animate-spin" /> Menyusun Cetakan Kertas...
                </span>
                <span className="font-mono text-cyan-500">95%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--border-color)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-pink-500 to-indigo-500 transition-all duration-700"
                  style={{ width: '95%' }}
                />
              </div>
            </div>
          ) : (
            <button
              onClick={onCompileAndDownload}
              className="w-full flex items-center justify-center gap-2 asymmetric-pill bg-gradient-to-tr from-[var(--text-main)] via-[var(--text-main)] to-indigo-950 text-[var(--bg-color)] py-4 text-sm font-black uppercase tracking-wider shadow-xl group hover:opacity-95 active:scale-[0.99] transition-all"
            >
              <QrCode size={16} /> Selesai &amp; Unduh QR
            </button>
          )}
          <p className="text-[10px] text-center font-mono text-[var(--text-muted)] uppercase">
            Klik untuk menyusun kolase, menyimpan secara lokal, dan membuat portal unduhan QR.
          </p>
        </div>

      </div>
    </footer>
  );
}
