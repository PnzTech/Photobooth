/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useCallback } from 'react';
import { useCamera } from './hooks/useCamera';
import { usePhotobooth } from './hooks/usePhotobooth';

// Subcomponents
import { Header } from './components/Header';
import { LeftPanel } from './components/LeftPanel';
import { RightPanel } from './components/RightPanel';
import { Workspace } from './components/Workspace';
import { Footer } from './components/Footer';
import { QRModal } from './components/QRModal';

import { LAYOUTS } from './constants';
import { generateComposedLayout } from './utils/canvasRenderer';
import { SlidersHorizontal, Image, Sparkles, FolderHeart, LayoutGrid, Camera } from 'lucide-react';

export default function App() {
  // 1. Core State Handlers
  const camera = useCamera();
  const booth = usePhotobooth();

  // Rendering loading state for high-res compositing
  const [isProcessing, setIsProcessing] = useState(false);
  const [finalCompositeUrl, setFinalCompositeUrl] = useState<string | null>(null);

  // Tablet & Mobile Active Work Panel (Toggles left/right panels on smaller width screens)
  const [mobileActivePanel, setMobileActivePanel] = useState<'viewfinder' | 'layouts' | 'retouch'>('viewfinder');

  const activeLayout = LAYOUTS.find((l) => l.id === booth.selectedLayoutId) || LAYOUTS[2];

  // Auto-Save Recovery and Persistence
  useEffect(() => {
    try {
      const savedAutosave = localStorage.getItem('neobooth_autosave_v2');
      if (savedAutosave) {
        const config = JSON.parse(savedAutosave);
        if (config.selectedLayoutId) booth.setSelectedLayoutId(config.selectedLayoutId);
        if (config.filters) booth.setFilters(config.filters);
        if (config.bgSettings) booth.setBgSettings(config.bgSettings);
        if (config.frameStyleId) booth.setFrameStyleId(config.frameStyleId);
      }
    } catch (e) {
      console.warn('Autosave recovery bypassed:', e);
    }
  }, []);

  // Save changes automatically as soon as any print customization is adjusted
  useEffect(() => {
    try {
      const config = {
        selectedLayoutId: booth.selectedLayoutId,
        filters: booth.filters,
        bgSettings: booth.bgSettings,
        frameStyleId: booth.frameStyleId
      };
      localStorage.setItem('neobooth_autosave_v2', JSON.stringify(config));
    } catch (e) {
      console.warn('Autosave caching failed:', e);
    }
  }, [booth.selectedLayoutId, booth.filters, booth.bgSettings, booth.frameStyleId]);

  // Keyboard Shortcuts Setup
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if the user is typing into textareas, selectors, or input fields
      const activeElement = document.activeElement;
      if (
        activeElement &&
        (activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          activeElement.getAttribute('contenteditable') === 'true')
      ) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      // Spacebar: Shutter Loop start
      if (e.key === ' ' && (booth.sessionState === 'idle' || booth.sessionState === 'completed')) {
        e.preventDefault();
        booth.startFullCaptureWorkflow();
        setMobileActivePanel('viewfinder');
      }

      // Delete/Backspace: Remove selected editor layer
      if ((e.key === 'Delete' || e.key === 'Backspace') && booth.selectedLayerId) {
        e.preventDefault();
        booth.removeSelectedLayer();
      }

      // Ctrl + Z: Undo
      if (isCmdOrCtrl && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        booth.performUndo();
      }

      // Ctrl + Y: Redo
      if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        booth.performRedo();
      }

      // Ctrl + S: Finish and Trigger Export QR Modal
      if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleCompilePipeline();
      }

      // Arrow Keys: Move selected graphic element layer around precisely
      if (booth.selectedLayerId && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 3 : 1; // Faster nudge with Shift
        booth.updateSelectedLayerProps((layer) => {
          let nx = layer.x;
          let ny = layer.y;
          if (e.key === 'ArrowLeft') nx = Math.max(0, nx - step);
          if (e.key === 'ArrowRight') nx = Math.min(100, nx + step);
          if (e.key === 'ArrowUp') ny = Math.max(0, ny - step);
          if (e.key === 'ArrowDown') ny = Math.min(100, ny + step);
          return { ...layer, x: nx, y: ny };
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    booth.sessionState,
    booth.selectedLayerId,
    booth.startFullCaptureWorkflow,
    booth.removeSelectedLayer,
    booth.performUndo,
    booth.performRedo,
    booth.updateSelectedLayerProps
  ]);

  // Master Canvas Composite compiler pipeline
  const handleCompilePipeline = useCallback(async () => {
    setIsProcessing(true);
    try {
      const dataUrl = await generateComposedLayout(
        activeLayout,
        booth.capturedSlots,
        booth.filters,
        booth.bgSettings,
        booth.editorLayers,
        booth.frameStyleId,
        booth.watermarkText,
        booth.photoCornerRoundness
      );

      if (dataUrl) {
        setFinalCompositeUrl(dataUrl);
        booth.saveToLocalGallery(dataUrl);
        booth.executeQRGeneration(dataUrl);
        booth.setSessionState('completed');
      }
    } catch (e) {
      console.error('Final image compilation pipeline encountered errors:', e);
    } finally {
      setIsProcessing(false);
    }
  }, [activeLayout, booth]);

  const totalRequiredSlots = booth.appMode === 'photo' ? activeLayout.slots : (booth.appMode === 'gif' ? 4 : 6);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-color)] text-[var(--text-main)] overflow-x-hidden selection:bg-[var(--text-main)] selection:text-[var(--bg-color)] smooth-all">
      
      {/* 1. Header Toolbar */}
      <Header
        theme={booth.theme}
        toggleTheme={booth.toggleTheme}
        sessionState={booth.sessionState}
        appMode={booth.appMode}
        activeSlotIndex={booth.activeSlotIndex}
        totalSlots={totalRequiredSlots}
        selectedLayoutName={activeLayout.name}
      />

      {/* 2. Main 3-Column Studio Workspace */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-5 h-auto lg:h-[calc(100vh-4rem)] overflow-hidden">
        
        {/* PANEL A: Left control configurations (Only visible on Desktop lg screens) */}
        <aside className="hidden lg:block lg:col-span-1 border-r border-[var(--border-color)] overflow-y-auto">
          <LeftPanel
            appMode={booth.appMode}
            setAppMode={booth.setAppMode}
            selectedLayoutId={booth.selectedLayoutId}
            setSelectedLayoutId={booth.setSelectedLayoutId}
            countdownDuration={booth.countdownDuration}
            setCountdownDuration={booth.setCountdownDuration}
            onAddSticker={booth.addStickerLayer}
            disabled={booth.sessionState === 'countdown' || booth.sessionState === 'capturing'}
          />
        </aside>

        {/* PANEL B: Central Viewfinder Workstation (Main viewport spacing) */}
        <main className="col-span-1 lg:col-span-2 xl:col-span-3 flex flex-col overflow-y-auto custom-scrollbar h-full justify-between">
          
          {/* Mobile/Tablet Sub-Navigation for switching panels on compact devices */}
          {booth.sessionState !== 'countdown' && booth.sessionState !== 'capturing' && (
            <div className="lg:hidden flex items-center justify-around border-b border-[var(--border-color)] bg-[var(--panel-color)] px-4 py-2 text-xs font-bold uppercase tracking-wider sticky top-0 z-10 w-full shadow-sm">
              <button
                onClick={() => setMobileActivePanel('layouts')}
                className={`flex items-center gap-1.5 py-2 px-3 rounded-lg transition-colors ${
                  mobileActivePanel === 'layouts'
                    ? 'bg-[var(--text-main)] text-[var(--bg-color)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <LayoutGrid size={14} /> Layout
              </button>
              <button
                onClick={() => setMobileActivePanel('viewfinder')}
                className={`flex items-center gap-1.5 py-2 px-3 rounded-lg transition-colors ${
                  mobileActivePanel === 'viewfinder'
                    ? 'bg-[var(--text-main)] text-[var(--bg-color)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Camera size={14} /> Kamera
              </button>
              <button
                onClick={() => setMobileActivePanel('retouch')}
                className={`flex items-center gap-1.5 py-2 px-3 rounded-lg transition-colors ${
                  mobileActivePanel === 'retouch'
                    ? 'bg-[var(--text-main)] text-[var(--bg-color)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <SlidersHorizontal size={14} /> Bingkai & Urutan
              </button>
            </div>
          )}

          <div className="flex-grow flex flex-col items-center justify-start p-2 sm:p-4">
            {/* Conditional mobile columns rendering */}
            <div className="w-full max-w-xl">
              {(mobileActivePanel === 'viewfinder' || booth.sessionState === 'countdown' || booth.sessionState === 'capturing' || booth.sessionState === 'preparing') ? (
                <Workspace
                  sessionState={booth.sessionState}
                  setSessionState={booth.setSessionState}
                  appMode={booth.appMode}
                  capturedSlots={booth.capturedSlots}
                  activeSlotIndex={booth.activeSlotIndex}
                  setActiveSlotIndex={booth.setActiveSlotIndex}
                  countdownVal={booth.countdownVal}
                  triggerFlash={booth.triggerFlash}
                  stream={camera.stream}
                  isSimulatorActive={camera.isSimulatorActive}
                  startSimulator={camera.startSimulator}
                  initializeCamera={camera.initializeCamera}
                  saveSnapshotToActiveSlot={booth.saveSnapshotToActiveSlot}
                  totalSlots={totalRequiredSlots}
                  startFullCaptureWorkflow={booth.startFullCaptureWorkflow}
                  filters={booth.filters}
                  bgSettings={booth.bgSettings}
                  editorLayers={booth.editorLayers}
                  setEditorLayers={booth.setEditorLayers}
                  selectedLayerId={booth.selectedLayerId}
                  setSelectedLayerId={booth.setSelectedLayerId}
                  updateSelectedLayerProps={booth.updateSelectedLayerProps}
                  frameStyleId={booth.frameStyleId}
                  watermarkText={booth.watermarkText}
                  countdownDuration={booth.countdownDuration}
                  selectedLayoutId={booth.selectedLayoutId}
                  isAutoSequence={booth.isAutoSequence}
                  startInstantCaptureWorkflow={booth.startInstantCaptureWorkflow}
                  photoCornerRoundness={booth.photoCornerRoundness}
                />
              ) : (
                <div className="flex flex-col gap-4 w-full">
                  <div className="w-full max-w-md mx-auto">
                    <Workspace
                      sessionState={booth.sessionState}
                      setSessionState={booth.setSessionState}
                      appMode={booth.appMode}
                      capturedSlots={booth.capturedSlots}
                      activeSlotIndex={booth.activeSlotIndex}
                      setActiveSlotIndex={booth.setActiveSlotIndex}
                      countdownVal={booth.countdownVal}
                      triggerFlash={booth.triggerFlash}
                      stream={camera.stream}
                      isSimulatorActive={camera.isSimulatorActive}
                      startSimulator={camera.startSimulator}
                      initializeCamera={camera.initializeCamera}
                      saveSnapshotToActiveSlot={booth.saveSnapshotToActiveSlot}
                      totalSlots={totalRequiredSlots}
                      startFullCaptureWorkflow={booth.startFullCaptureWorkflow}
                      filters={booth.filters}
                      bgSettings={booth.bgSettings}
                      editorLayers={booth.editorLayers}
                      setEditorLayers={booth.setEditorLayers}
                      selectedLayerId={booth.selectedLayerId}
                      setSelectedLayerId={booth.setSelectedLayerId}
                      updateSelectedLayerProps={booth.updateSelectedLayerProps}
                      frameStyleId={booth.frameStyleId}
                      watermarkText={booth.watermarkText}
                      countdownDuration={booth.countdownDuration}
                      selectedLayoutId={booth.selectedLayoutId}
                      isAutoSequence={booth.isAutoSequence}
                      startInstantCaptureWorkflow={booth.startInstantCaptureWorkflow}
                      photoCornerRoundness={booth.photoCornerRoundness}
                    />
                  </div>

                  {mobileActivePanel === 'layouts' && (
                    <div className="lg:hidden block h-[38vh] min-h-[280px] rounded-2xl border border-[var(--border-color)] overflow-hidden shadow-lg bg-[var(--panel-color)]">
                      <LeftPanel
                        appMode={booth.appMode}
                        setAppMode={booth.setAppMode}
                        selectedLayoutId={booth.selectedLayoutId}
                        setSelectedLayoutId={booth.setSelectedLayoutId}
                        countdownDuration={booth.countdownDuration}
                        setCountdownDuration={booth.setCountdownDuration}
                        onAddSticker={booth.addStickerLayer}
                        disabled={booth.sessionState === 'countdown' || booth.sessionState === 'capturing'}
                      />
                    </div>
                  )}

                  {mobileActivePanel === 'retouch' && (
                    <div className="lg:hidden block h-[38vh] min-h-[280px] rounded-2xl border border-[var(--border-color)] overflow-hidden shadow-lg bg-[var(--panel-color)]">
                      <RightPanel
                        filters={booth.filters}
                        setFilters={booth.setFilters}
                        bgSettings={booth.bgSettings}
                        setBgSettings={booth.setBgSettings}
                        editorLayers={booth.editorLayers}
                        selectedLayerId={booth.selectedLayerId}
                        setSelectedLayerId={booth.setSelectedLayerId}
                        updateSelectedLayerProps={booth.updateSelectedLayerProps}
                        removeSelectedLayer={booth.removeSelectedLayer}
                        onAddTextLayer={booth.addTextLayer}
                        capturedSlots={booth.capturedSlots}
                        swapSlots={booth.swapSlots}
                        triggerRetakeSlot={booth.triggerRetakeSlot}
                        resetAllAdjustments={booth.resetAllAdjustments}
                        frameStyleId={booth.frameStyleId}
                        setFrameStyleId={booth.setFrameStyleId}
                        watermarkText={booth.watermarkText}
                        setWatermarkText={booth.setWatermarkText}
                        photoCornerRoundness={booth.photoCornerRoundness}
                        setPhotoCornerRoundness={booth.setPhotoCornerRoundness}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

        </main>

        {/* PANEL C: Right Retouch custom workbench options (Only visible on Desktop lg screens) */}
        <aside className="hidden lg:block lg:col-span-1 border-l border-[var(--border-color)] overflow-y-auto">
          <RightPanel
            filters={booth.filters}
            setFilters={booth.setFilters}
            bgSettings={booth.bgSettings}
            setBgSettings={booth.setBgSettings}
            editorLayers={booth.editorLayers}
            selectedLayerId={booth.selectedLayerId}
            setSelectedLayerId={booth.setSelectedLayerId}
            updateSelectedLayerProps={booth.updateSelectedLayerProps}
            removeSelectedLayer={booth.removeSelectedLayer}
            onAddTextLayer={booth.addTextLayer}
            capturedSlots={booth.capturedSlots}
            swapSlots={booth.swapSlots}
            triggerRetakeSlot={booth.triggerRetakeSlot}
            resetAllAdjustments={booth.resetAllAdjustments}
            frameStyleId={booth.frameStyleId}
            setFrameStyleId={booth.setFrameStyleId}
            watermarkText={booth.watermarkText}
            setWatermarkText={booth.setWatermarkText}
            photoCornerRoundness={booth.photoCornerRoundness}
            setPhotoCornerRoundness={booth.setPhotoCornerRoundness}
          />
        </aside>

      </div>

      {/* 3. Footer Operations tray panel */}
      <Footer
        galleryItems={booth.galleryItems}
        setGalleryItems={booth.setGalleryItems}
        appMode={booth.appMode}
        onCompileAndDownload={handleCompilePipeline}
        isProcessing={isProcessing}
      />

      {/* 4. Complete Scan and Get Print Modal Popup overlay */}
      <QRModal
        isOpen={booth.isQRModalOpen}
        onClose={() => booth.setIsQRModalOpen(false)}
        compositeImage={finalCompositeUrl}
        qrUrl={booth.qrCodeData?.url || 'https://neobooth.studio/ready'}
        downloadsRemaining={booth.qrCodeData?.downloads}
      />

    </div>
  );
}
