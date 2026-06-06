/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X, QrCode, Download, Edit2, Share2, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

interface QRModalProps {
  isOpen: boolean;
  onClose: () => void;
  compositeImage: string | null;
  qrUrl: string;
  downloadsRemaining?: number;
}

export function QRModal({
  isOpen,
  onClose,
  compositeImage,
  qrUrl,
  downloadsRemaining = 5
}: QRModalProps) {
  const [expireCountdown, setExpireCountdown] = useState(180); // 3 minutes expiration time

  // Countdown timer for link expiration
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setExpireCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const formatExpiryTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  // Helper trigger to download file directly
  const handleDownload = () => {
    if (!compositeImage) return;
    const link = document.createElement('a');
    link.download = `neobooth-developed-${Date.now()}.jpg`;
    link.href = compositeImage;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 1. Backdrop Blur overlay */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
      />

      {/* 2. Modal Body content */}
      <div className="relative w-full max-w-md transform rounded-3xl bg-[var(--bg-color)] border border-[var(--border-color)] p-6 shadow-2xl transition-all duration-300 select-none animate-in fade-in zoom-in-95 duration-200 text-[var(--text-main)]">
        
        {/* Close Button top corner */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--panel-color)] text-[var(--text-muted)] border border-[var(--border-color)] hover:text-[var(--text-main)] transition-colors"
        >
          <X size={14} />
        </button>

        {/* Head description */}
        <div className="text-center mb-6">
          <span className="text-[9px] font-mono font-bold tracking-widest text-indigo-500 bg-indigo-500/10 px-2.5 py-1 rounded-full uppercase">
            Lembar Cetak Selesai Diproses
          </span>
          <h3 className="font-space-grotesk text-lg font-extrabold tracking-tight mt-2">
            Pindai &amp; Unduh Foto
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Pindai kode QR di bawah ini dengan kamera ponsel Anda untuk segera mengunduh foto ke galeri perangkat perangkat Anda!
          </p>
        </div>

        {/* Diagonal bento panel for QR Code and dynamic grid lines */}
        <div className="flex flex-col items-center gap-4 bg-[var(--panel-color)] p-6 rounded-2xl border border-[var(--border-color)] relative overflow-hidden shadow-inner">
          
          {/* Aesthetic Scanner line animation */}
          <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent top-[20%] animate-pulse pointer-events-none" />

          {/* QR Code Container */}
          <div className="relative p-4 rounded-xl bg-white border border-slate-200 shadow-md">
            {/* Custom stylized QR representation using CSS vector Grid */}
            <div className="h-44 w-44 grid grid-cols-5 gap-1.5 p-1 text-slate-900">
              {/* Corner anchors */}
              <div className="bg-slate-950 border-[3px] border-slate-950 rounded p-[3px] flex items-center justify-center">
                <div className="w-full h-full bg-white rounded-[1px]" />
              </div>
              <div className="bg-slate-600 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-700 rounded-sm" />
              <div className="bg-slate-950 border-[3px] border-slate-950 rounded p-[3px] flex items-center justify-center">
                <div className="w-full h-full bg-white rounded-[1px]" />
              </div>
              
              {/* Row 2 random bits */}
              <div className="bg-slate-800 rounded-sm" />
              <div className="bg-slate-400 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-400 rounded-sm" />

              {/* Row 3 random bits */}
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-600 rounded-sm" />
              <div className="bg-slate-200 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-800 rounded-sm" />

              {/* Row 4 random bits */}
              <div className="bg-slate-400 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-400 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />

              {/* Row 5 corner anchors */}
              <div className="bg-slate-950 border-[3px] border-slate-950 rounded p-[3px] flex items-center justify-center">
                <div className="w-full h-full bg-white rounded-[1px]" />
              </div>
              <div className="bg-slate-800 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
              <div className="bg-slate-500 rounded-sm" />
              <div className="bg-slate-950 rounded-sm" />
            </div>
          </div>

          {/* Dynamic Link URL info */}
          <div className="text-center font-mono">
            <span className="text-[10px] bg-slate-200 dark:bg-slate-800 px-3 py-1 rounded text-[var(--text-main)] overflow-ellipsis block max-w-xs overflow-hidden">
              {qrUrl}
            </span>
          </div>

          {/* Expire / telemetry readings */}
          <div className="flex items-center gap-4 text-[10px] text-[var(--text-muted)] font-mono uppercase tracking-wider mt-1">
            <span>QR Kedaluwarsa: <strong className={expireCountdown < 30 ? 'text-red-500 animate-pulse' : 'text-[var(--text-main)]'}>{formatExpiryTime(expireCountdown)}</strong></span>
            <span>•</span>
            <span>Sisa Sesi: <strong className="text-[var(--text-main)]">{downloadsRemaining}</strong></span>
          </div>
        </div>

        {/* Split action triggers at footer of pop-up */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--panel-color)] text-xs font-bold py-3 uppercase tracking-wider hover:bg-[var(--border-color)] transition-all"
          >
            <Edit2 size={13} /> Edit Lagi
          </button>
          
          <button
            onClick={handleDownload}
            disabled={!compositeImage}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--text-main)] text-[var(--bg-color)] text-xs font-black py-3 uppercase tracking-wider hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40"
          >
            <Download size={13} /> Simpan Langsung
          </button>
        </div>

        <div className="flex items-start gap-2 bg-slate-200/40 dark:bg-slate-800/40 p-3 rounded-xl border border-[var(--border-color)] mt-4">
          <AlertCircle size={14} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
          <p className="text-[10px] font-mono text-[var(--text-muted)] leading-relaxed">
            PENGINGAT SISTEM: Hasil cetak kolase foto ini telah disimpan dengan aman. Anda juga dapat mengetuk kanan atau menekan lama lembar cetak di tengah layar untuk menyalin atau mengunduhnya secara lokal.
          </p>
        </div>

      </div>
    </div>
  );
}
