/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [isSimulatorActive, setIsSimulatorActive] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const simulatorTimerRef = useRef<number | null>(null);
  const simulatorStateRef = useRef({
    hue: 130,
    direction: 1,
    time: 0,
    elements: Array.from({ length: 15 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 30 + 10,
      speed: Math.random() * 0.8 + 0.2,
      phase: Math.random() * Math.PI * 2
    }))
  });

  // Query video devices
  const updateDevicesList = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(d => d.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !activeDeviceId) {
        setActiveDeviceId(videoDevices[0].deviceId);
      }
    } catch (e) {
      console.warn('Could not enumerate video devices:', e);
    }
  }, [activeDeviceId]);

  // Clean open streams
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setStream(null);
    }
    if (simulatorTimerRef.current) {
      cancelAnimationFrame(simulatorTimerRef.current);
      simulatorTimerRef.current = null;
    }
  }, []);

  // Set up the studio simulator animation in canvas
  const startSimulator = useCallback((canvas: HTMLCanvasElement | null) => {
    if (simulatorTimerRef.current) {
      cancelAnimationFrame(simulatorTimerRef.current);
    }
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (w === 0 || h === 0) {
        simulatorTimerRef.current = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, w, h);
      const state = simulatorStateRef.current;
      state.time += 0.01;

      // Draw gorgeous neon gradient studio backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      const hue1 = (state.hue + Math.sin(state.time * 0.3) * 30) % 360;
      const hue2 = (hue1 + 120) % 360;
      bgGrad.addColorStop(0, `hsl(${hue1}, 70%, 15%)`);
      bgGrad.addColorStop(0.5, `hsl(${(hue1 + 60) % 360}, 60%, 20%)`);
      bgGrad.addColorStop(1, `hsl(${hue2}, 75%, 10%)`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Draw floating bokeh particles
      state.elements.forEach(el => {
        el.y -= el.speed;
        if (el.y < -el.size) {
          el.y = h + el.size;
          el.x = Math.random() * w;
        }
        const pulse = Math.sin(state.time * 1.5 + el.phase) * 0.3 + 0.7;
        const bokehGrad = ctx.createRadialGradient(
          el.x, el.y, 0,
          el.x, el.y, el.size * pulse
        );
        bokehGrad.addColorStop(0, `hsla(${(hue1 + 40) % 360}, 100%, 75%, ${0.15 * pulse})`);
        bokehGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bokehGrad;
        ctx.beginPath();
        ctx.arc(el.x, el.y, el.size * pulse, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw animated high-end vector silhouette representing "User standing in Photobooth"
      ctx.save();
      ctx.translate(w / 2, h * 0.7);

      // Simple body scaling & breathing motion
      const breath = Math.sin(state.time * 2.2) * 0.02;
      ctx.scale(1 + breath, 1 - breath);

      // Draw shoulders/torso
      ctx.beginPath();
      ctx.ellipse(0, h * 0.4, 110, 140, 0, 0, Math.PI * 2);
      const torsoGrad = ctx.createLinearGradient(-110, 0, 110, 0);
      torsoGrad.addColorStop(0, `hsl(${(hue1 + 30) % 360}, 60%, 45%)`);
      torsoGrad.addColorStop(0.5, `hsl(${(hue1 + 15) % 360}, 50%, 55%)`);
      torsoGrad.addColorStop(1, `hsl(${hue1 % 360}, 60%, 40%)`);
      ctx.fillStyle = torsoGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Draw neck
      ctx.beginPath();
      ctx.rect(-22, h * 0.2, 44, h * 0.15);
      ctx.fillStyle = `hsl(${hue1 % 360}, 40%, 65%)`;
      ctx.fill();
      ctx.stroke();

      // Draw head with slight hover
      ctx.translate(0, -60 + Math.cos(state.time * 1.8) * 8);
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 62, 0, 0, Math.PI * 2);
      const headGrad = ctx.createRadialGradient(0, -15, 10, 0, 0, 60);
      headGrad.addColorStop(0, `hsl(${(hue2 + 20) % 360}, 75%, 75%)`);
      headGrad.addColorStop(1, `hsl(${hue2 % 360}, 70%, 50%)`);
      ctx.fillStyle = headGrad;
      ctx.fill();
      ctx.stroke();

      // Fun customizable items: Hair or Sunglasses!
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      // Y2K Retro Cap
      ctx.arc(0, -25, 52, Math.PI, 0, false);
      ctx.lineTo(80, -20);
      ctx.lineTo(50, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sleek retro sunglasses
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.beginPath();
      // Left lens
      ctx.roundRect(-34, -4, 26, 16, 4);
      // Right lens
      ctx.roundRect(8, -4, 26, 16, 4);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#22D3EE';
      ctx.stroke();

      // Smiling mouth
      ctx.beginPath();
      ctx.arc(0, 24, 12, 0, Math.PI, false);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.restore();

      // Dynamic informational text in corner
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.fillText("[NEOBOOTH SIMULATOR MODE ACTIVE]", 24, 32);
      ctx.fillText("FPS: 60 • SIMULATED WEBCAM FEED", 24, 48);

      // Live frame tracking dots
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(w - 32, 28, 6, 0, Math.PI * 2);
      ctx.fill();

      simulatorTimerRef.current = requestAnimationFrame(render);
    };

    simulatorTimerRef.current = requestAnimationFrame(render);
  }, []);

  // Initialize camera stream
  const initializeCamera = useCallback(async (deviceId?: string) => {
    setIsInitializing(true);
    setPermissionError(null);
    stopCamera();

    const targetDevice = deviceId || activeDeviceId;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('UserMedia API not supported');
      }

      const constraints: MediaStreamConstraints = {
        video: targetDevice ? { 
          deviceId: { exact: targetDevice },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } : { 
          facingMode: 'user',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setIsSimulatorActive(false);

      // Keep tracking device
      const tracks = mediaStream.getVideoTracks();
      if (tracks.length > 0) {
        const settings = tracks[0].getSettings();
        if (settings.deviceId) {
          setActiveDeviceId(settings.deviceId);
        }
      }

      await updateDevicesList();
    } catch (err: any) {
      console.warn('Webcam initialization failed. Activating professional NeoBooth Simulator.', err);
      setIsSimulatorActive(true);
      setPermissionError('Camera blocked or unavailable. Running in Virtual Studio Simulator.');
    } finally {
      setIsInitializing(false);
    }
  }, [activeDeviceId, stopCamera, updateDevicesList]);

  // Switch to specific camera
  const switchCamera = useCallback(async (deviceId: string) => {
    setActiveDeviceId(deviceId);
    await initializeCamera(deviceId);
  }, [initializeCamera]);

  // Handle unload and tab changes
  useEffect(() => {
    initializeCamera();
    return () => {
      stopCamera();
    };
  }, [initializeCamera, stopCamera]);

  return {
    stream,
    devices,
    activeDeviceId,
    permissionError,
    isSimulatorActive,
    isInitializing,
    initializeCamera,
    switchCamera,
    stopCamera,
    startSimulator
  };
}
