/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Sparkles, Move, RotateCw, Trash2, Scissors } from 'lucide-react';
import { SessionState, AppMode, CapturedSlot, FilterSettings, BackgroundSettings, EditorLayer, LayoutConfig } from '../types';
import { FRAME_COLORS, LAYOUTS } from '../constants';
import { renderSlotToCanvas } from '../utils/canvasRenderer';

interface WorkspaceProps {
  sessionState: SessionState;
  setSessionState: (s: SessionState) => void;
  appMode: AppMode;
  capturedSlots: CapturedSlot[];
  activeSlotIndex: number;
  setActiveSlotIndex: (idx: number) => void;
  countdownVal: number;
  triggerFlash: boolean;
  stream: MediaStream | null;
  isSimulatorActive: boolean;
  startSimulator: (canvas: HTMLCanvasElement | null) => void;
  initializeCamera: () => void;
  saveSnapshotToActiveSlot: (bytes: string) => void;
  totalSlots: number;
  startFullCaptureWorkflow: () => void;
  filters: FilterSettings;
  bgSettings: BackgroundSettings;
  editorLayers: EditorLayer[];
  setEditorLayers: React.Dispatch<React.SetStateAction<EditorLayer[]>>;
  selectedLayerId: string | null;
  setSelectedLayerId: (id: string | null) => void;
  updateSelectedLayerProps: (updater: (l: EditorLayer) => EditorLayer) => void;
  frameStyleId: string;
  watermarkText: string;
  countdownDuration?: number;
  
  // New layout and sequencing parameters
  selectedLayoutId: string;
  isAutoSequence: boolean;
  startInstantCaptureWorkflow: () => void;
  photoCornerRoundness: number;
}

// Organic scatter coordinates array to draw randomized decorative frame elements in real-time preview
const PRESET_SCATTERS = Array.from({ length: 42 }).map((_, i) => {
  const sinval = Math.sin(i * 354.123 + 2.5);
  const cosval = Math.cos(i * 982.456 + 7.8);
  const sinval2 = Math.sin(i * 492.3 + 9.1);
  return {
    x: Math.abs(Math.floor(sinval * 10000)) % 100,
    y: Math.abs(Math.floor(cosval * 10000)) % 100,
    size: (Math.abs(Math.floor(sinval2 * 10000)) % 13) + 9, // 9px to 22px
    rotation: Math.floor(sinval * 360),
    opacity: (Math.abs(Math.floor(cosval * 10000)) % 35) / 100 + 0.25, // 0.25 to 0.6 opacity
  };
});

const getFrameBackgroundStyle = (frame: any) => {
  const base = { backgroundColor: frame.bg, color: frame.text };
  const primaryColor = frame.motifColors?.[0] || '#FFFFFF';
  const secondaryColor = frame.motifColors?.[1] || '#000000';

  switch (frame.motifType) {
    case 'polka-dot':
    case 'polka-dot-mint':
    case 'sweetheart':
    case 'cherry-blossom':
      // Return solid bases because these will be rendered using high-fidelity organic scattered HTML element arrays
      return base;
    case 'cosmic-stars':
      return {
        ...base,
        backgroundColor: '#0A0F1D',
        backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px), radial-gradient(circle, ${primaryColor} 1px, transparent 2px)`,
        backgroundSize: '24px 24px, 48px 48px',
        backgroundPosition: '0 0, 12px 12px'
      };
    case 'vaporwave-grid':
      return {
        ...base,
        backgroundColor: '#1A0B2E',
        backgroundImage: `linear-gradient(${primaryColor} 1px, transparent 1px), linear-gradient(90deg, ${primaryColor} 1px, transparent 1px)`,
        backgroundSize: '20px 20px'
      };
    case 'chessboard':
      return {
        ...base,
        backgroundImage: `linear-gradient(45deg, ${secondaryColor} 25%, transparent 25%), linear-gradient(-45deg, ${secondaryColor} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${secondaryColor} 75%), linear-gradient(-45deg, transparent 75%, ${secondaryColor} 75%)`,
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px'
      };
    case 'marble':
      return {
        ...base,
        backgroundImage: 'radial-gradient(ellipse at 50% 50%, rgba(200,200,200,0.06) 0%, rgba(255,255,255,0.75) 100%)',
        border: '1px solid rgba(0,0,0,0.06)'
      };
    case 'cheetah':
      return {
        ...base,
        backgroundColor: '#FEF3C7',
        backgroundImage: `radial-gradient(${secondaryColor} 10%, transparent 11%), radial-gradient(${primaryColor} 20%, transparent 21%)`,
        backgroundSize: '24px 24px',
        backgroundPosition: '0 0, 12px 12px'
      };
    case 'daisy':
      return {
        ...base,
        backgroundColor: '#ECFDF5',
        backgroundImage: `radial-gradient(${primaryColor} 12%, transparent 13%), radial-gradient(${secondaryColor} 25%, transparent 26%)`,
        backgroundSize: '24px 24px',
        backgroundPosition: '0 0, 12px 12px'
      };
    case 'golden-stripes':
      return {
        ...base,
        backgroundColor: '#111827',
        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, ${primaryColor} 10px, ${primaryColor} 11px)`
      };
    case 'retro-wave':
      return {
        ...base,
        backgroundColor: '#0F051D',
        backgroundImage: `linear-gradient(${secondaryColor} 1px, transparent 1px), linear-gradient(90deg, ${secondaryColor} 1px, transparent 1px)`,
        backgroundSize: '16px 16px'
      };
    case 'vintage-stars':
      return {
        ...base,
        backgroundColor: '#FCF8F2',
        backgroundImage: `radial-gradient(${primaryColor} 10%, transparent 11%), radial-gradient(${secondaryColor} 15%, transparent 16%)`,
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 10px 10px'
      };
    case 'zebra':
      return {
        ...base,
        backgroundColor: '#FFFFFF',
        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 12px, ${primaryColor} 12px, ${primaryColor} 15px)`
      };
    default:
      return base;
  }
};

export function Workspace({
  sessionState,
  setSessionState,
  appMode,
  capturedSlots,
  activeSlotIndex,
  setActiveSlotIndex,
  countdownVal,
  triggerFlash,
  stream,
  isSimulatorActive,
  startSimulator,
  initializeCamera,
  saveSnapshotToActiveSlot,
  totalSlots,
  startFullCaptureWorkflow,
  filters,
  bgSettings,
  editorLayers,
  setEditorLayers,
  selectedLayerId,
  setSelectedLayerId,
  updateSelectedLayerProps,
  frameStyleId,
  watermarkText,
  countdownDuration = 3,
  selectedLayoutId,
  isAutoSequence,
  startInstantCaptureWorkflow,
  photoCornerRoundness
}: WorkspaceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const simulatorCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Timers and state refs to allow clean stopping/cancellation of sequence loops
  const nextStepTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStateRef = useRef(sessionState);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);
  
  // Drag states for WYSIWYG editor layers
  const [isDraggingLayer, setIsDraggingLayer] = useState(false);
  const [dragStartOffset, setDragStartOffset] = useState({ x: 0, y: 0 });

  // Render video stream when it's ready
  useEffect(() => {
    if (videoRef.current && stream && !isSimulatorActive) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, isSimulatorActive]);

  // Start animated simulator canvas if camera fails
  useEffect(() => {
    if (isSimulatorActive && simulatorCanvasRef.current) {
      startSimulator(simulatorCanvasRef.current);
    }
  }, [isSimulatorActive, startSimulator, sessionState]);

  // Capture frame function (Real shutter snap)
  useEffect(() => {
    if (sessionState === 'capturing') {
      const snapShot = () => {
        // Double check we are still actively capturing, not aborted!
        if (sessionStateRef.current !== 'capturing') return;

        const canvas = document.createElement('canvas');
        let srcW = 640;
        let srcH = 480;

        if (videoRef.current && !isSimulatorActive) {
          srcW = videoRef.current.videoWidth || 640;
          srcH = videoRef.current.videoHeight || 480;
        } else if (simulatorCanvasRef.current) {
          srcW = simulatorCanvasRef.current.width || 640;
          srcH = simulatorCanvasRef.current.height || 480;
        }

        canvas.width = srcW;
        canvas.height = srcH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Draw camera frame or simulator canvas State
        if (videoRef.current && !isSimulatorActive) {
          // Mirror flip the selfie output to match real reflection
          ctx.translate(srcW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(videoRef.current, 0, 0, srcW, srcH);
        } else if (simulatorCanvasRef.current) {
          ctx.drawImage(simulatorCanvasRef.current, 0, 0, srcW, srcH);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        saveSnapshotToActiveSlot(dataUrl);

        // Progress to next slot
        const nextIndex = activeSlotIndex + 1;
        if (isAutoSequence) {
          if (nextIndex < totalSlots) {
            nextStepTimeoutRef.current = setTimeout(() => {
              if (sessionStateRef.current === 'capturing') {
                setActiveSlotIndex(nextIndex);
                setSessionState('countdown');
              }
            }, 100);
          } else {
            // Finished all required shots, open Editor
            nextStepTimeoutRef.current = setTimeout(() => {
              if (sessionStateRef.current === 'capturing') {
                setSessionState('editing');
              }
            }, 100);
          }
        } else {
          // Manual Capture Mode (Instant snapshot)
          const isAllFull = nextIndex >= totalSlots;
          nextStepTimeoutRef.current = setTimeout(() => {
            if (sessionStateRef.current === 'capturing') {
              if (isAllFull) {
                setSessionState('editing');
              } else {
                setActiveSlotIndex(nextIndex);
                setSessionState('idle'); // Await manual trigger for next photo slot
              }
            }
          }, 100);
        }
      };

      // Shutter snap latency
      const timer = setTimeout(snapShot, 350);
      return () => {
        clearTimeout(timer);
        if (nextStepTimeoutRef.current) {
          clearTimeout(nextStepTimeoutRef.current);
        }
      };
    }
  }, [sessionState, isSimulatorActive, activeSlotIndex, totalSlots, saveSnapshotToActiveSlot, setSessionState, setActiveSlotIndex, isAutoSequence]);

  // Handle Layer Selection and Drag Initiations
  const handleLayerMouseDown = (e: React.MouseEvent | React.TouchEvent, layerId: string) => {
    e.stopPropagation();
    setSelectedLayerId(layerId);
    setIsDraggingLayer(true);

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const clickXPercent = ((clientX - rect.left) / rect.width) * 100;
      const clickYPercent = ((clientY - rect.top) / rect.height) * 100;
      
      const layer = editorLayers.find(l => l.id === layerId);
      if (layer) {
        setDragStartOffset({
          x: clickXPercent - layer.x,
          y: clickYPercent - layer.y
        });
      }
    }
  };

  const handleContainerMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDraggingLayer || !selectedLayerId || !containerRef.current) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const rect = containerRef.current.getBoundingClientRect();
    const cursorXPercent = ((clientX - rect.left) / rect.width) * 100;
    const cursorYPercent = ((clientY - rect.top) / rect.height) * 100;

    const targetX = Math.max(0, Math.min(100, cursorXPercent - dragStartOffset.x));
    const targetY = Math.max(0, Math.min(100, cursorYPercent - dragStartOffset.y));

    updateSelectedLayerProps(l => ({
      ...l,
      x: Math.round(targetX * 10) / 10,
      y: Math.round(targetY * 10) / 10
    }));
  };

  const handleContainerMouseUp = () => {
    setIsDraggingLayer(false);
  };

  // Quick keyboard and element modifications
  const deleteSelectedLayer = () => {
    if (!selectedLayerId) return;
    setEditorLayers(prev => prev.filter(l => l.id !== selectedLayerId));
    setSelectedLayerId(null);
  };

  const currentLayoutConfig = LAYOUTS.find(l => l.id === selectedLayoutId) || LAYOUTS.find(l => l.id === 'four-grid')!;

  const frameColorsStr = FRAME_COLORS.find(f => f.id === frameStyleId) || FRAME_COLORS[0];

  return (
    <div
      onMouseMove={handleContainerMouseMove}
      onTouchMove={handleContainerMouseMove}
      onMouseUp={handleContainerMouseUp}
      onTouchEnd={handleContainerMouseUp}
      onClick={() => setSelectedLayerId(null)}
      className="flex flex-col items-center justify-center p-4 md:p-6 lg:p-8 bg-[var(--bg-color)] ring-1 ring-[var(--border-color)] overflow-hidden relative"
    >
      
      {/* Dynamic Viewfinder Layer Container */}
      <div
        ref={containerRef}
        className="relative w-full max-w-lg aspect-[4/5] rounded-2xl border border-[var(--border-color)] bg-black shadow-2xl overflow-hidden transition-all duration-300"
      >
        {/* CORNER BRACKET VISUALIZERS FOR STUDIO ASPECT */}
        <div className="bracket-corner" />
        <div className="bracket-bottom" />

        {/* 1. COMPILATION IN PROGRESS & COUNTDOWN LAYERS */}
        {sessionState === 'countdown' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/40 backdrop-blur-xs select-none">
            <span className="absolute animate-ping text-[12vw] text-white opacity-25 font-space-grotesk font-black leading-none">
              {countdownVal}
            </span>
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-black font-space-grotesk text-5xl font-extrabold shadow-2xl scale-[1.01] animate-bounce">
              {countdownVal}
            </div>
            <p className="mt-4 font-mono text-xs uppercase tracking-widest text-white/90">
              Membingkai jepretan kamera...
            </p>
          </div>
        )}

        {/* 2. CAMERA WHITE SHUTTER FLASH OVERLAY */}
        <div className={`absolute inset-0 z-30 bg-white pointer-events-none transition-opacity duration-300 ${
          triggerFlash ? 'opacity-100' : 'opacity-0'
        }`} />

        {/* 3. CORE VIEWFINDER ENGINE (Webcam or Visual Simulator) */}
        {(sessionState === 'idle' || sessionState === 'countdown' || sessionState === 'capturing' || sessionState === 'preparing') && (
          <div className="relative h-full w-full">
            {isSimulatorActive ? (
              <canvas
                ref={simulatorCanvasRef}
                width={500}
                height={625}
                className="h-full w-full object-cover scale-x-[-1]"
              />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover scale-x-[-1]"
              />
            )}

            {/* Simulated Live Filters Watermark */}
            <div className="absolute bottom-4 left-4 z-10 font-mono text-[9px] text-white/70 bg-black/40 backdrop-blur-md px-2.5 py-1.5 rounded-md border border-white/10">
              ISO: 400 • APERTURE: f/1.8 • EKSPOSUR: {filters.exposure}%
            </div>
          </div>
        )}

        {/* 4. RETOUCHING & GRAPHICS CANVAS BUILDER (WYSIWYG EDIT STATE) */}
        {(sessionState === 'editing' || sessionState === 'completed' || sessionState === 'previewing' || sessionState === 'exporting') && (
          <div 
            className="absolute inset-0 h-full w-full select-none flex flex-col justify-between smooth-all transition-colors shadow-inner relative overflow-y-auto scrollbar-thin scrollbar-thumb-slate-400/20 scrollbar-track-transparent [scrollbar-width:thin]"
            style={{
              ...getFrameBackgroundStyle(frameColorsStr),
              paddingTop: '13%',
              paddingLeft: '5.5%',
              paddingRight: '5.5%',
              paddingBottom: '12%',
            }}
          >
            {/* Beautiful real-time scattered overlays for custom frame style motifs */}
            {(frameColorsStr.motifType === 'polka-dot' || frameColorsStr.motifType === 'polka-dot-mint') && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30 z-0">
                {PRESET_SCATTERS.map((s, idx) => {
                  const items = ['●', '∘', '•'];
                  const text = items[idx % items.length];
                  return (
                    <span 
                      key={idx} 
                      className="absolute font-black leading-none text-center select-none"
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        fontSize: `${s.size * 0.6}px`,
                        opacity: s.opacity,
                        color: frameColorsStr.motifColors?.[0] || '#FFFFFF'
                      }}
                    >
                      {text}
                    </span>
                  );
                })}
              </div>
            )}

            {frameColorsStr.motifType === 'sweetheart' && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-40 z-0 border-none outline-none">
                {PRESET_SCATTERS.map((s, idx) => {
                  const items = ['♥', '🌸', '✨'];
                  const text = items[idx % items.length];
                  const color = idx % 2 === 0 ? (frameColorsStr.motifColors?.[0] || '#FDA4AF') : (frameColorsStr.motifColors?.[1] || '#F33F5E');
                  return (
                    <span 
                      key={idx} 
                      className="absolute font-semibold leading-none text-center select-none"
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        fontSize: `${s.size * 0.7}px`,
                        transform: `rotate(${s.rotation}deg)`,
                        opacity: s.opacity,
                        color: color
                      }}
                    >
                      {text}
                    </span>
                  );
                })}
              </div>
            )}

            {frameColorsStr.motifType === 'cherry-blossom' && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-45 z-0 border-none outline-none">
                {PRESET_SCATTERS.map((s, idx) => {
                  const items = ['🌸', '🌸', '♥', '✨', '˚'];
                  const text = items[idx % items.length];
                  const color = idx % 3 === 0 ? (frameColorsStr.motifColors?.[1] || '#FF1493') : (frameColorsStr.motifColors?.[0] || '#FFC0CB');
                  return (
                    <span 
                      key={idx} 
                      className="absolute font-semibold leading-none text-center select-none"
                      style={{
                        left: `${s.x}%`,
                        top: `${s.y}%`,
                        fontSize: `${s.size * 0.75}px`,
                        transform: `rotate(${s.rotation}deg)`,
                        opacity: s.opacity + 0.1,
                        color: color
                      }}
                    >
                      {text}
                    </span>
                  );
                })}
              </div>
            )}

            {/* STITCHED GRID FRAMES FOR EDITOR PREVIEWING (Using layout rows and columns configuration) */}
            <div className="flex-grow w-full grid gap-2 z-10" style={{
              gridTemplateColumns: `repeat(${currentLayoutConfig.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${currentLayoutConfig.rows}, minmax(0, 1fr))`
            }}>
              {capturedSlots.map((slot, index) => {
                const isSelected = activeSlotIndex === index;
                return (
                  <div
                    key={slot.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlotIndex(index);
                    }}
                    className={`relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-800/90 aspect-square border ${
                      isSelected ? 'ring-2 ring-[var(--text-main)] border-transparent' : 'border-[var(--border-color)]/20'
                    }`}
                    style={{
                      borderRadius: `${photoCornerRoundness}px`
                    }}
                  >
                    {slot.image ? (
                      <div className="relative w-full h-full">
                        <img
                           referrerPolicy="no-referrer"
                          src={slot.image}
                          className="w-full h-full object-cover"
                          style={{
                            filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`,
                            transform: `scale(${slot.crop.zoom}) rotate(${slot.crop.rotate}deg) translate(${slot.crop.panX}%, ${slot.crop.panY}%) scaleX(${slot.crop.flipH ? -1 : 1}) scaleY(${slot.crop.flipV ? -1 : 1})`
                          }}
                          alt={`slot ${index}`}
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 font-mono text-[9px]">
                        <span>FOTO {index + 1}</span>
                        <span className="text-[8px] opacity-60">KOSONG</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* PAPER FOOTER WATERMARK LINE (Replaced with namaku PNZTECH STUDIO) */}
            <div className="w-full py-[1.5%] text-center mt-1 border-t border-[var(--border-color)]/10 z-10 flex-shrink-0">
              <span className="font-space-grotesk font-extrabold text-[10px] tracking-widest uppercase" style={{ color: frameColorsStr.text }}>
                {`PNZTECH STUDIO • ${new Date().toLocaleDateString()}`}
              </span>
            </div>

            {/* INTERACTIVE COMPONENT LAYERS (WYSIWYG TARGET HOVER) */}
            {editorLayers.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  onTouchStart={(e) => handleLayerMouseDown(e, layer.id)}
                  onMouseDown={(e) => handleLayerMouseDown(e, layer.id)}
                  className={`absolute cursor-move select-none p-2 border ${
                    isSelected
                      ? 'border-[var(--text-main)] rounded-lg bg-[var(--bg-color)]/60 backdrop-blur-sm shadow-lg pointer-events-auto scale-110 z-30'
                      : 'border-transparent z-10 hover:border-dashed hover:border-gray-400'
                  }`}
                  style={{
                    left: `${layer.x}%`,
                    top: `${layer.y}%`,
                    transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scale(${layer.scale})`,
                    fontFamily: layer.type === 'text' ? layer.fontFamily : 'inherit',
                    color: layer.type === 'text' ? layer.color : 'inherit'
                  }}
                >
                  {/* Visual Drag helper rings */}
                  {isSelected && (
                    <div className="absolute -top-3 -right-3 rounded-full bg-rose-500 text-white p-1 hover:bg-rose-600 scale-95 pointer-events-auto cursor-crosshair" onClick={deleteSelectedLayer}>
                      <Trash2 size={9} />
                    </div>
                  )}

                  {layer.type === 'text' ? (
                    <span className="text-xs font-semibold whitespace-pre tracking-wide leading-none">{layer.content}</span>
                  ) : (
                    <span className="text-3xl leading-none">{layer.content}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* CORE CONTROL ACTION BUTTONS UNDER VIEWFINDER */}
      <div className="flex w-full max-w-lg items-center justify-between gap-2.5 mt-6">
        
        {/* Reset active project state */}
        <button
          onClick={() => {
            setSessionState('idle');
            setActiveSlotIndex(0);
            initializeCamera();
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-extrabold uppercase tracking-wider transition-all hover:opacity-95 ${
            sessionState === 'countdown' || sessionState === 'capturing'
              ? 'border-rose-500/30 bg-rose-500 text-white hover:bg-rose-600'
              : 'border-[var(--border-color)] bg-[var(--panel-color)] text-[var(--text-main)] hover:bg-[var(--border-color)]'
          }`}
        >
          {sessionState === 'countdown' || sessionState === 'capturing' ? (
            <>
              <Trash2 size={12} /> Batal
            </>
          ) : (
            <>
              <RefreshCw size={12} /> Atur Ulang
            </>
          )}
        </button>

        {/* Shutter 1: Instant Shutter */}
        <button
          disabled={sessionState === 'countdown' || sessionState === 'capturing'}
          onClick={startInstantCaptureWorkflow}
          className="flex-1 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-xl py-3 px-2 text-[11px] font-extrabold uppercase tracking-wider hover:opacity-90 active:scale-[0.97] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-md"
        >
          <Sparkles size={12} /> Jepret Instan
        </button>

        {/* Shutter 2: Sequential Shutter */}
        <button
          disabled={sessionState === 'countdown' || sessionState === 'capturing'}
          onClick={startFullCaptureWorkflow}
          className="flex-1 bg-[var(--text-main)] text-[var(--bg-color)] rounded-xl py-3 px-2 text-[11px] font-extrabold uppercase tracking-wider hover:opacity-90 active:scale-[0.97] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-md"
        >
          <Camera size={12} className="stroke-[2.5]" /> Beruntun
        </button>

      </div>
      
    </div>
  );
}
