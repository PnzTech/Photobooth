/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  AppMode,
  SessionState,
  LayoutType,
  CapturedSlot,
  FilterSettings,
  BackgroundSettings,
  EditorLayer,
  GalleryItem,
  HistoryState
} from '../types';
import { DEFAULT_FILTERS, DEFAULT_CROP, DEFAULT_BG, LAYOUTS } from '../constants';

const HISTORY_MAX_DEPTH = 30;

export function usePhotobooth() {
  // 1. Session & Layout States
  const [appMode, setAppMode] = useState<AppMode>('photo');
  const [sessionState, setSessionState] = useState<SessionState>('idle');
  const [selectedLayoutId, setSelectedLayoutId] = useState<LayoutType>('four-grid');
  const [countdownDuration, setCountdownDuration] = useState<number>(3); // 3, 5, 10
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [countdownVal, setCountdownVal] = useState<number>(0);
  const [watermarkText, setWatermarkText] = useState<string>('');
  const [frameStyleId, setFrameStyleId] = useState<string>('classic-white');
  const [isAutoSequence, setIsAutoSequence] = useState<boolean>(true);

  // Customizable photo corners (border-radius / corner roundness)
  const [photoCornerRoundness, setPhotoCornerRoundness] = useState<number>(0);

  // Slots state
  const [capturedSlots, setCapturedSlots] = useState<CapturedSlot[]>([]);
  
  // Custom non-destructive image adjustments
  const [filters, setFilters] = useState<FilterSettings>(DEFAULT_FILTERS);
  const [bgSettings, setBgSettings] = useState<BackgroundSettings>(DEFAULT_BG);

  // Editor interactive layers
  const [editorLayers, setEditorLayers] = useState<EditorLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);

  // Gallery items and QR code
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [isQRModalOpen, setIsQRModalOpen] = useState<boolean>(false);
  const [qrCodeData, setQrCodeData] = useState<{ url: string; delay: number; downloads: number } | null>(null);

  // Standard modes configuration parameters
  const [gifDelay, setGifDelay] = useState<number>(300); // ms per frame
  const [boomerangSpeed, setBoomerangSpeed] = useState<number>(250); // loop timer offset

  // System Dark/Light Theme (Default Dark for Elegant Dark aesthetic)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  // Trigger camera flash effect in JSX
  const [triggerFlash, setTriggerFlash] = useState<boolean>(false);

  // History Trackers for Undo / Redo
  const [historyStack, setHistoryStack] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Track if audio sound can be played
  const audioContextRef = useRef<AudioContext | null>(null);

  // Load from local storage on bootstrap
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('neobooth_theme') || 'dark';
      setTheme(savedTheme as 'light' | 'dark');
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');

      const savedGallery = localStorage.getItem('neobooth_gallery');
      if (savedGallery) {
        setGalleryItems(JSON.parse(savedGallery));
      }

      const savedWatermark = localStorage.getItem('neobooth_watermark');
      if (savedWatermark) {
        setWatermarkText(savedWatermark);
      }
    } catch (e) {
      console.warn('Failed to load photobooth preferences from LocalStorage:', e);
    }
  }, []);

  // Save gallery whenever it updates
  useEffect(() => {
    try {
      localStorage.setItem('neobooth_gallery', JSON.stringify(galleryItems));
    } catch (e) {
      console.warn('LocalStorage gallery synchronization failed:', e);
    }
  }, [galleryItems]);

  // Synchronize system light-dark classes
  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('neobooth_theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  // Compute total layout slots required for active layout configuration
  const getActiveLayoutConfig = useCallback(() => {
    return LAYOUTS.find(l => l.id === selectedLayoutId) || LAYOUTS[2];
  }, [selectedLayoutId]);

  // Initialize slots
  const resetSlots = useCallback(() => {
    const layout = getActiveLayoutConfig();
    const count = appMode === 'photo' ? layout.slots : (appMode === 'gif' ? 4 : 6);
    const slots: CapturedSlot[] = Array.from({ length: count }, (_, idx) => ({
      id: `slot-${idx}`,
      image: null,
      crop: { ...DEFAULT_CROP }
    }));
    setCapturedSlots(slots);
    setActiveSlotIndex(0);
    setEditorLayers([]);
    setSelectedLayerId(null);
  }, [selectedLayoutId, appMode, getActiveLayoutConfig]);

  // Initialize Slots on App Mode or Layout toggle
  useEffect(() => {
    resetSlots();
  }, [selectedLayoutId, appMode, resetSlots]);

  // Push state details for Undo-Redo
  const pushToHistory = useCallback((currentLayers: EditorLayer[], currentSlots: CapturedSlot[], currentFilters: FilterSettings) => {
    const stateCopy: HistoryState = {
      layers: JSON.parse(JSON.stringify(currentLayers)),
      slots: JSON.parse(JSON.stringify(currentSlots)),
      filters: { ...currentFilters }
    };

    setHistoryStack(prevStack => {
      const truncated = prevStack.slice(0, historyIndex + 1);
      const newStack = [...truncated, stateCopy];
      if (newStack.length > HISTORY_MAX_DEPTH) {
        newStack.shift();
      }
      setHistoryIndex(newStack.length - 1);
      return newStack;
    });
  }, [historyIndex]);

  // Perform multi-step Undo action
  const performUndo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      const prevState = historyStack[prevIdx];
      setEditorLayers(JSON.parse(JSON.stringify(prevState.layers)));
      setCapturedSlots(JSON.parse(JSON.stringify(prevState.slots)));
      setFilters({ ...prevState.filters });
      setHistoryIndex(prevIdx);
    }
  }, [historyIndex, historyStack]);

  // Perform multi-step Redo action
  const performRedo = useCallback(() => {
    if (historyIndex < historyStack.length - 1) {
      const nextIdx = historyIndex + 1;
      const nextState = historyStack[nextIdx];
      setEditorLayers(JSON.parse(JSON.stringify(nextState.layers)));
      setCapturedSlots(JSON.parse(JSON.stringify(nextState.slots)));
      setFilters({ ...nextState.filters });
      setHistoryIndex(nextIdx);
    }
  }, [historyIndex, historyStack]);

  // Sound generator (beeps) to avoid external audio asset loading errors
  const playBeepTone = useCallback((frequency: number, duration: number) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Audio might be blocked by user activation
    }
  }, []);

  // Capture Frame handler
  const saveSnapshotToActiveSlot = useCallback((imageBytes: string) => {
    setCapturedSlots(prev => {
      const copy = [...prev];
      if (copy[activeSlotIndex]) {
        copy[activeSlotIndex] = {
          ...copy[activeSlotIndex],
          image: imageBytes
        };
      }
      // Save history after changing slots
      setTimeout(() => pushToHistory(editorLayers, copy, filters), 50);
      return copy;
    });
  }, [activeSlotIndex, editorLayers, filters, pushToHistory]);

  // Slot Management Action: Swap Slots
  const swapSlots = useCallback((idx1: number, idx2: number) => {
    if (idx1 < 0 || idx1 >= capturedSlots.length || idx2 < 0 || idx2 >= capturedSlots.length) return;
    setCapturedSlots(prev => {
      const copy = [...prev];
      const temp = copy[idx1];
      copy[idx1] = copy[idx2];
      copy[idx2] = temp;
      setTimeout(() => pushToHistory(editorLayers, copy, filters), 50);
      return copy;
    });
  }, [capturedSlots.length, editorLayers, filters, pushToHistory]);

  // Slot Management Action: Retake Specific Slot
  const triggerRetakeSlot = useCallback((index: number) => {
    setActiveSlotIndex(index);
    if (countdownDuration === 0) {
      setSessionState('capturing');
      setTriggerFlash(true);
      playBeepTone(880, 0.4);
      setTimeout(() => {
        setTriggerFlash(false);
      }, 400);
    } else {
      setSessionState('countdown');
      setCountdownVal(countdownDuration);
    }
  }, [countdownDuration, playBeepTone]);

  // Add new stickers and text vectors to the layers inspector
  const addTextLayer = useCallback((textString: string, fontOpt: string = 'space-grotesk', colorHex: string = '#0F172A') => {
    const newLayer: EditorLayer = {
      id: `text-${Date.now()}`,
      type: 'text',
      content: textString || 'NEO STUDIO',
      x: 50,
      y: 50,
      scale: 1.0,
      rotation: 0,
      fontFamily: fontOpt,
      color: colorHex,
      fontWeight: '600'
    };
    setEditorLayers(prev => {
      const next = [...prev, newLayer];
      pushToHistory(next, capturedSlots, filters);
      return next;
    });
    setSelectedLayerId(newLayer.id);
  }, [capturedSlots, filters, pushToHistory]);

  const addStickerLayer = useCallback((stickerEmoji: string) => {
    const newLayer: EditorLayer = {
      id: `sticker-${Date.now()}`,
      type: 'sticker',
      content: stickerEmoji,
      x: Math.random() * 20 + 40,
      y: Math.random() * 20 + 40,
      scale: 1.2,
      rotation: Math.floor(Math.random() * 20) - 10
    };
    setEditorLayers(prev => {
      const next = [...prev, newLayer];
      pushToHistory(next, capturedSlots, filters);
      return next;
    });
    setSelectedLayerId(newLayer.id);
  }, [capturedSlots, filters, pushToHistory]);

  const removeSelectedLayer = useCallback(() => {
    if (!selectedLayerId) return;
    setEditorLayers(prev => {
      const next = prev.filter(l => l.id !== selectedLayerId);
      pushToHistory(next, capturedSlots, filters);
      return next;
    });
    setSelectedLayerId(null);
  }, [selectedLayerId, capturedSlots, filters, pushToHistory]);

  const updateSelectedLayerProps = useCallback((updater: (layer: EditorLayer) => EditorLayer) => {
    if (!selectedLayerId) return;
    setEditorLayers(prev => {
      const next = prev.map(l => (l.id === selectedLayerId ? updater(l) : l));
      // Soft debounce history or push
      return next;
    });
  }, [selectedLayerId]);

  // Reset Adjustments
  const resetAllAdjustments = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setBgSettings(DEFAULT_BG);
    setCapturedSlots(prev => {
      const resetCrops = prev.map(s => ({ ...s, crop: { ...DEFAULT_CROP } }));
      setTimeout(() => pushToHistory(editorLayers, resetCrops, DEFAULT_FILTERS), 50);
      return resetCrops;
    });
  }, [editorLayers, pushToHistory]);

  // Session state engine handler
  const startFullCaptureWorkflow = useCallback(() => {
    setIsAutoSequence(true);
    resetSlots();
    if (countdownDuration === 0) {
      setSessionState('capturing');
      setTriggerFlash(true);
      playBeepTone(880, 0.4);
      setTimeout(() => {
        setTriggerFlash(false);
      }, 400);
    } else {
      setSessionState('countdown');
      setCountdownVal(countdownDuration);
      playBeepTone(440, 0.1);
    }
  }, [countdownDuration, resetSlots, playBeepTone]);

  // Instant snapshot capture workflow launcher (manual snapshot slot by slot)
  const startInstantCaptureWorkflow = useCallback(() => {
    setIsAutoSequence(false);
    
    // Check if we already finished capturing or we are editing, reset first
    const isAllFull = capturedSlots.length > 0 && capturedSlots.every(s => s.image !== null);
    if (isAllFull || sessionState === 'completed' || sessionState === 'editing' || sessionState === 'idle') {
      if (isAllFull || sessionState === 'completed' || sessionState === 'editing') {
        resetSlots();
        setActiveSlotIndex(0);
      }
    }

    setSessionState('capturing');
    setTriggerFlash(true);
    playBeepTone(880, 0.4);
    setTimeout(() => {
      setTriggerFlash(false);
    }, 400);
  }, [sessionState, capturedSlots, resetSlots]);

  // Main countdown heart-beat loop
  useEffect(() => {
    if (sessionState !== 'countdown') return;

    if (countdownDuration === 0) {
      setSessionState('capturing');
      setTriggerFlash(true);
      playBeepTone(880, 0.4);
      setTimeout(() => {
        setTriggerFlash(false);
      }, 400);
      return;
    }

    const interval = setInterval(() => {
      setCountdownVal(current => {
        if (current <= 1) {
          clearInterval(interval);
          // Set to capturing state
          setSessionState('capturing');
          setTriggerFlash(true);
          playBeepTone(880, 0.4);
          
          // Brief timeout to simulate shutter capture latency
          setTimeout(() => {
            setTriggerFlash(false);
          }, 400);

          return 0;
        } else {
          // Normal beep
          playBeepTone(520, 0.15);
          return current - 1;
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [sessionState, countdownDuration, playBeepTone]);

  // Finalize full-resolution QR Download
  const executeQRGeneration = useCallback((compositeDataUrl: string) => {
    setIsQRModalOpen(true);
    // Mimic real-time backend deployment
    setQrCodeData({
      url: `https://neobooth.studio/share/${Math.random().toString(36).substring(2, 9)}`,
      delay: Math.floor(Math.random() * 50) + 120, // simulate cloud transfer delay
      downloads: 1
    });
  }, []);

  // Save composite to history gallery
  const saveToLocalGallery = useCallback((imageSrc: string) => {
    const newItem: GalleryItem = {
      id: `art-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: appMode,
      layout: selectedLayoutId,
      thumbnail: imageSrc,
      fullAsset: imageSrc
    };
    setGalleryItems(prev => [newItem, ...prev]);
  }, [appMode, selectedLayoutId]);

  return {
    appMode,
    setAppMode,
    sessionState,
    setSessionState,
    selectedLayoutId,
    setSelectedLayoutId,
    countdownDuration,
    setCountdownDuration,
    activeSlotIndex,
    setActiveSlotIndex,
    countdownVal,
    capturedSlots,
    setCapturedSlots,
    filters,
    setFilters,
    bgSettings,
    setBgSettings,
    editorLayers,
    setEditorLayers,
    selectedLayerId,
    setSelectedLayerId,
    galleryItems,
    setGalleryItems,
    isQRModalOpen,
    setIsQRModalOpen,
    qrCodeData,
    triggerFlash,
    theme,
    toggleTheme,
    startFullCaptureWorkflow,
    saveSnapshotToActiveSlot,
    swapSlots,
    triggerRetakeSlot,
    addTextLayer,
    addStickerLayer,
    removeSelectedLayer,
    updateSelectedLayerProps,
    resetAllAdjustments,
    performUndo,
    performRedo,
    executeQRGeneration,
    saveToLocalGallery,
    watermarkText,
    setWatermarkText,
    frameStyleId,
    setFrameStyleId,
    gifDelay,
    setGifDelay,
    boomerangSpeed,
    setBoomerangSpeed,
    isAutoSequence,
    setIsAutoSequence,
    photoCornerRoundness,
    setPhotoCornerRoundness,
    startInstantCaptureWorkflow
  };
}
