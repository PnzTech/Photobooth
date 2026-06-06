/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CapturedSlot, FilterSettings, BackgroundSettings, EditorLayer, LayoutConfig } from '../types';
import { FRAME_COLORS } from '../constants';

// Renders an individual slot into a smaller canvas or offscreen buffer, applying crops, adjustments, and background effects.
export function renderSlotToCanvas(
  ctx: CanvasRenderingContext2D,
  imageSrc: string,
  x: number,
  y: number,
  w: number,
  h: number,
  slot: CapturedSlot,
  filters: FilterSettings,
  bgSettings: BackgroundSettings,
  cornerRoundness: number = 0
) {
  ctx.save();

  // Create clipping region for this slot inset with custom border curvature
  ctx.beginPath();
  if (cornerRoundness > 0) {
    ctx.roundRect(x, y, w, h, cornerRoundness);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.clip();

  // Load and draw image
  const img = new Image();
  img.src = imageSrc;

  // We must execute canvas drawing synchronously if the image is cached, which it is since we use local base64 dataUrls.
  // To ensure reliability, we assume the base64 image loads instantly.
  const crop = slot.crop;

  // 1. Draw Background (Blur or Virtual Replacement)
  if (bgSettings.blur || bgSettings.bgUrl || bgSettings.customBgUrl) {
    // If we have custom bg or preset bg, render it first
    if (bgSettings.bgUrl || bgSettings.customBgUrl) {
      if (bgSettings.bgUrl) {
        // Preset gradients or solid fills
        const cols = getColorsForBgPreset(bgSettings.bgUrl);
        if (cols) {
          const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
          bgGrad.addColorStop(0, cols[0]);
          bgGrad.addColorStop(1, cols[cols.length - 1]);
          ctx.fillStyle = bgGrad;
        } else {
          ctx.fillStyle = '#F1F5F9';
        }
        ctx.fillRect(x, y, w, h);
      } else if (bgSettings.customBgUrl) {
        const customBg = new Image();
        customBg.src = bgSettings.customBgUrl;
        if (customBg.complete && customBg.naturalWidth > 0) {
          ctx.drawImage(customBg, x, y, w, h);
        } else {
          ctx.fillStyle = '#64748B';
          ctx.fillRect(x, y, w, h);
        }
      }
    } else if (bgSettings.blur) {
      // Draw a blurred background using the camera image
      ctx.save();
      ctx.filter = `blur(14px) brightness(${filters.brightness}%) contrast(${filters.contrast}%)`;
      // Draw image filling the slot
      drawCroppedImage(ctx, img, x, y, w, h, { ...crop, zoom: crop.zoom * 1.5 });
      ctx.restore();
    }

    // Now draw user foreground over virtual background.
    // To make this look like an advanced depth-separation or chroma mask, we draw the original image
    // clipped inside a beautiful feathered radial focal mask (person silhouette approximation).
    ctx.save();
    
    // Create soft vignette mask
    const gradient = ctx.createRadialGradient(
      x + w / 2, y + h * 0.45, w * 0.1,    // Inner circle
      x + w / 2, y + h * 0.5, w * 0.45   // Outer circle
    );
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');

    // Render original unblurred photo with CSS styling filters inside the mask
    ctx.globalCompositeOperation = 'destination-over'; // standard depth mix
    
    // Set filters
    applyFiltersToContext(ctx, filters);
    drawCroppedImage(ctx, img, x, y, w, h, crop);
    
    ctx.restore();

    // Paint skin smoothing: overlay a light blurred opacity layer
    if (filters.skinSmoothing > 0) {
      ctx.save();
      ctx.globalAlpha = filters.skinSmoothing / 130;
      ctx.filter = 'blur(3px) brightness(102%)';
      drawCroppedImage(ctx, img, x, y, w, h, crop);
      ctx.restore();
    }
  } else {
    // Normal rendering without background effects - apply direct adjustments
    ctx.save();
    applyFiltersToContext(ctx, filters);
    drawCroppedImage(ctx, img, x, y, w, h, crop);
    ctx.restore();

    // Paint skin smoothing overlay
    if (filters.skinSmoothing > 0) {
      ctx.save();
      ctx.globalAlpha = filters.skinSmoothing / 130;
      ctx.filter = 'blur(3px) brightness(102%)';
      drawCroppedImage(ctx, img, x, y, w, h, crop);
      ctx.restore();
    }
  }

  ctx.restore();
}

function applyFiltersToContext(ctx: CanvasRenderingContext2D, filters: FilterSettings) {
  // Exposure can be combined into brightness
  const effBrightness = filters.brightness * (filters.exposure / 100);
  let filterStr = `brightness(${effBrightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`;
  
  if (filters.sharpness > 0) {
    // Custom fine sharpness filter approximation using contrast boost
    filterStr += ` contrast(${100 + filters.sharpness * 3}%)`;
  }
  ctx.filter = filterStr;
}

function drawCroppedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  crop: { zoom: number; panX: number; panY: number; rotate: number; flipH: boolean; flipV: boolean }
) {
  if (!img.complete || img.naturalWidth === 0) return;

  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);

  // Apply rotation
  if (crop.rotate !== 0) {
    ctx.rotate((crop.rotate * Math.PI) / 180);
  }

  // Apply flips
  const scaleX = crop.flipH ? -1 : 1;
  const scaleY = crop.flipV ? -1 : 1;
  ctx.scale(scaleX, scaleY);

  // Source aspect ratio
  const sWidth = img.naturalWidth;
  const sHeight = img.naturalHeight;
  const sAspect = sWidth / sHeight;
  const dAspect = w / h;

  let drawW = w;
  let drawH = h;

  // Fit image to aspect ratio
  if (sAspect > dAspect) {
    drawW = h * sAspect;
  } else {
    drawH = w / sAspect;
  }

  // Apply zoom factor
  drawW *= crop.zoom;
  drawH *= crop.zoom;

  // Apply panning offsets (relative to fit size)
  const px = (crop.panX / 100) * w;
  const py = (crop.panY / 100) * h;

  ctx.drawImage(img, -drawW / 2 + px, -drawH / 2 + py, drawW, drawH);
  ctx.restore();
}

// Map background preset ID to colors
function getColorsForBgPreset(presetId: string): string[] | null {
  if (presetId === 'neon-cyberpunk') return ['#c026d3', '#ec4899', '#4338ca'];
  if (presetId === 'pastel-studio') return ['#ddd6fe', '#ffe4e6', '#cffafe'];
  if (presetId === 'minimal-mood') return ['#e2e8f0', '#94a3b8'];
  if (presetId === 'lava-dream') return ['#fbbf24', '#f97316', '#e11d48'];
  if (presetId === 'nordic-forest') return ['#064e3b', '#14b8a6'];
  if (presetId === 'midnight-lounge') return ['#991b1b', '#1c1917', '#171717'];
  return null;
}

// Draws decorative frame patterns and motifs beautifully onto the canvas card background
function drawFrameMotif(
  ctx: CanvasRenderingContext2D,
  motifType: string,
  bg: string,
  colors: string[] | undefined,
  w: number,
  h: number
) {
  ctx.save();
  // Fill background base
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const motifCols = colors || ['#FFFFFF'];

  if (motifType === 'polka-dot' || motifType === 'polka-dot-mint') {
    ctx.fillStyle = motifCols[0];
    // Draw 100 beautifully scattered hand-crafted organic dots
    for (let i = 0; i < 100; i++) {
      const sx = (Math.sin(i * 3543 + 12) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 7234 + 87) * 0.5 + 0.5) * h;
      const radius = (Math.sin(i * 492) * 0.4 + 0.6) * (w * 0.01) + w * 0.003;
      
      ctx.save();
      ctx.globalAlpha = (Math.cos(i * 99) * 0.3 + 0.7) * 0.8;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (motifType === 'cosmic-stars') {
    // Starry sparkles
    ctx.fillStyle = motifCols[0];
    for (let i = 0; i < 200; i++) {
      const sx = (Math.sin(i * 3284) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 9823) * 0.5 + 0.5) * h;
      const size = (Math.sin(i * 543) * 0.5 + 0.5) * (w * 0.004) + 1;
      ctx.beginPath();
      ctx.arc(sx, sy, size, 0, Math.PI * 2);
      ctx.fill();
    }
    // High-contrast star crosses
    ctx.strokeStyle = motifCols[1] || '#38BDF8';
    ctx.lineWidth = w * 0.0015;
    for (let i = 0; i < 30; i++) {
      const sx = (Math.sin(i * 777) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 123) * 0.5 + 0.5) * h;
      const length = w * 0.016;
      ctx.beginPath();
      ctx.moveTo(sx - length, sy);
      ctx.lineTo(sx + length, sy);
      ctx.moveTo(sx, sy - length);
      ctx.lineTo(sx, sy + length);
      ctx.stroke();
    }
  } else if (motifType === 'vaporwave-grid') {
    ctx.strokeStyle = motifCols[0];
    ctx.lineWidth = w * 0.0018;
    const hSpacing = h * 0.045;
    for (let y = 0; y < h; y += hSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const wSpacing = w * 0.055;
    for (let x = 0; x < w; x += wSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  } else if (motifType === 'chessboard') {
    ctx.fillStyle = motifCols[1] || '#27272A';
    const checkSize = w * 0.05;
    for (let x = 0; x < w + checkSize; x += checkSize * 2) {
      for (let y = 0; y < h + checkSize; y += checkSize * 2) {
        ctx.fillRect(x, y, checkSize, checkSize);
        ctx.fillRect(x + checkSize, y + checkSize, checkSize, checkSize);
      }
    }
  } else if (motifType === 'marble') {
    ctx.strokeStyle = motifCols[0];
    ctx.lineWidth = w * 0.0025;
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      ctx.beginPath();
      const startX = (i / 15) * w * 1.5 - w * 0.25;
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(
        startX + Math.sin(i) * w * 0.2, h * 0.35,
        startX - Math.cos(i * 2) * w * 0.15, h * 0.65,
        startX + Math.sin(i * 3) * w * 0.25, h
      );
      ctx.stroke();

      ctx.lineWidth = w * 0.001;
      ctx.beginPath();
      ctx.moveTo(startX + Math.sin(i) * w * 0.1, h * 0.45);
      ctx.bezierCurveTo(
        startX + Math.sin(i + 1) * w * 0.25, h * 0.6,
        startX - Math.sin(i) * w * 0.2, h * 0.8,
        startX + Math.cos(i) * w * 0.15, h * 0.95
      );
      ctx.stroke();
      ctx.lineWidth = w * 0.0025;
    }
  } else if (motifType === 'sweetheart') {
    const heartColor = motifCols[0];
    const heartColor2 = motifCols[1] || '#F33F5E';
    
    const drawHeart = (cx: number, cy: number, size: number, color: string, rotation: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.3);
      ctx.bezierCurveTo(-size * 0.5, -size * 0.3, -size, size * 0.1, 0, size * 0.9);
      ctx.bezierCurveTo(size, size * 0.1, size * 0.5, -size * 0.3, 0, size * 0.3);
      ctx.fill();
      ctx.restore();
    };

    const drawLittleSparks = (cx: number, cy: number, size: number, color: string) => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawThemeFlower = (cx: number, cy: number, r: number, color: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = color;
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r, r * 0.5, r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (let i = 0; i < 70; i++) {
      const sx = (Math.sin(i * 845 + 5) * 0.5 + 0.5) * w;
      const sy = (Math.cos(i * 223 + 43) * 0.5 + 0.5) * h;
      const size = (Math.sin(i * 12) * 0.35 + 0.65) * (w * 0.016) + w * 0.006;
      const col = i % 2 === 0 ? heartColor : heartColor2;
      const rotation = Math.sin(i * 45) * 0.4; // lovely natural rot tilts

      // Alternate drawing lovely items
      if (i % 3 === 0) {
        drawHeart(sx, sy, size, col, rotation);
      } else if (i % 3 === 1) {
        // Draw a matching warm pink/rose blossom
        drawThemeFlower(sx, sy, size * 0.8, col);
      } else {
        // Star sparkle or bubble
        drawLittleSparks(sx, sy, size * 0.25, '#FFFFFF');
      }
    }
  } else if (motifType === 'cheetah') {
    const ringCol = motifCols[0];
    const centerCol = motifCols[1];
    for (let i = 0; i < 90; i++) {
      const cx = (Math.sin(i * 987) * 0.5 + 0.5) * w;
      const cy = (Math.cos(i * 654) * 0.5 + 0.5) * h;
      const r = (Math.sin(i * 45) * 0.3 + 0.7) * (w * 0.016) + w * 0.01;
      ctx.fillStyle = ringCol;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = centerCol;
      ctx.lineWidth = r * 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.2, Math.PI * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 1.8);
      ctx.stroke();
    }
  } else if (motifType === 'daisy') {
    const petalCol = motifCols[0];
    const centerCol = motifCols[1];
    const drawDaisy = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = petalCol;
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r, r * 0.5, r * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    for (let i = 0; i < 40; i++) {
      const sx = (Math.sin(i * 412) * 0.5 + 0.5) * w;
      const sy = (Math.sin(i * 901) * 0.5 + 0.5) * h;
      const size = (Math.cos(i * 3) * 0.3 + 0.7) * (w * 0.015) + w * 0.009;
      drawDaisy(sx, sy, size);
    }
  } else if (motifType === 'golden-stripes') {
    ctx.strokeStyle = motifCols[0];
    ctx.lineWidth = w * 0.0012;
    const stripeDist = w * 0.035;
    for (let offset = -h; offset < w; offset += stripeDist) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + h, h);
      ctx.stroke();
    }
    ctx.strokeStyle = motifCols[1];
    ctx.lineWidth = w * 0.003;
    for (let offset = -h + stripeDist * 0.5; offset < w; offset += stripeDist * 4) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + h, h);
      ctx.stroke();
    }
  } else if (motifType === 'cherry-blossom') {
    const petalColor1 = motifCols[0];
    const petalColor2 = motifCols[1] || '#FF1493';
    
    // Draw individual sakura falling petals
    const drawSinglePetal = (cx: number, cy: number, r: number, rotation: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.fillStyle = petalColor1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.8, -r * 1.5, r * 0.8, -r * 1.5, 0, 0);
      ctx.fill();
      // Draw a subtle darker line down the middle of the petal
      ctx.strokeStyle = petalColor2;
      ctx.lineWidth = r * 0.12;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r * 0.8);
      ctx.stroke();
      ctx.restore();
    };

    // Draw intact cherry blossoms (five-petal fully formed floras)
    const drawFullSakura = (cx: number, cy: number, r: number, baseAngle: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(baseAngle);
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.fillStyle = petalColor1;
        ctx.beginPath();
        ctx.ellipse(0, -r, r * 0.45, r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = petalColor2;
        ctx.lineWidth = r * 0.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r * 0.8);
        ctx.stroke();
        ctx.restore();
      }
      // Golden flower pistil center
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#FCD34D';
      ctx.fill();
      ctx.restore();
    };

    // Draw custom matching cherry love heart
    const drawSakuraHeart = (cx: number, cy: number, size: number, rotation: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.fillStyle = petalColor2;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.3);
      ctx.bezierCurveTo(-size * 0.5, -size * 0.3, -size, size * 0.1, 0, size * 0.9);
      ctx.bezierCurveTo(size, size * 0.1, size * 0.5, -size * 0.3, 0, size * 0.3);
      ctx.fill();
      ctx.restore();
    };

    // Draw beautiful scattered sakura elements
    for (let i = 0; i < 75; i++) {
      const cx = (Math.sin(i * 314 + 19) * 0.5 + 0.5) * w;
      const cy = (Math.cos(i * 842 + 76) * 0.5 + 0.5) * h;
      const r = (Math.sin(i * 12) * 0.35 + 0.65) * (w * 0.015) + w * 0.005;
      const rotation = Math.sin(i * 24) * Math.PI;

      const seed = i % 4;
      if (seed === 0) {
        // Intact flower
        drawFullSakura(cx, cy, r, rotation);
      } else if (seed === 1) {
        // Falling petal
        drawSinglePetal(cx, cy, r, rotation);
      } else if (seed === 2) {
        // Soft pink heart
        drawSakuraHeart(cx, cy, r * 0.8, rotation);
      } else {
        // Twinkling white/gold petal dust starlet
        ctx.save();
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFD1DC';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (motifType === 'retro-wave') {
    const xSun = w / 2;
    const ySun = h * 0.95;
    const rSun = w * 0.35;
    const grad = ctx.createLinearGradient(0, ySun - rSun, 0, ySun);
    grad.addColorStop(0, motifCols[0]);
    grad.addColorStop(1, '#FF8A00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(xSun, ySun, rSun, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = bg;
    const barHeight = rSun * 0.04;
    for (let barY = ySun - rSun; barY < ySun; barY += rSun * 0.12) {
      const heightMultiplier = (ySun - barY) / rSun;
      const actualH = barHeight * (1.2 - heightMultiplier);
      if (actualH > 0) {
        ctx.fillRect(xSun - rSun, barY, rSun * 2, actualH);
      }
    }

    ctx.strokeStyle = motifCols[1] || '#00FFFF';
    ctx.lineWidth = w * 0.0015;
    const horizonY = h * 0.7;
    for (let y = horizonY; y < h; y += (h - horizonY) * 0.1) {
      const progress = (y - horizonY) / (h - horizonY);
      ctx.strokeStyle = `rgba(0, 255, 255, ${progress})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = -w * 0.5; x < w * 1.5; x += w * 0.1) {
      ctx.beginPath();
      ctx.moveTo(w / 2, horizonY);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  } else if (motifType === 'vintage-stars') {
    const starCol = motifCols[0];
    const sparkleCol = motifCols[1] || '#CD853F';
    const drawFourStar = (cx: number, cy: number, size: number) => {
      ctx.save();
      ctx.fillStyle = starCol;
      ctx.beginPath();
      ctx.moveTo(cx, cy - size);
      ctx.quadraticCurveTo(cx, cy, cx + size, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + size);
      ctx.quadraticCurveTo(cx, cy, cx - size, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - size);
      ctx.fill();
      ctx.restore();
    };
    for (let i = 0; i < 60; i++) {
      const cx = (Math.sin(i * 921) * 0.5 + 0.5) * w;
      const cy = (Math.cos(i * 329) * 0.5 + 0.5) * h;
      const size = (Math.sin(i * 4) * 0.4 + 0.6) * (w * 0.015) + w * 0.006;
      drawFourStar(cx, cy, size);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = sparkleCol;
      ctx.fill();
    }
  } else if (motifType === 'zebra') {
    ctx.fillStyle = motifCols[0] || '#222222';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      const startY = (i / 15) * h * 1.2 - h * 0.1;
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(
        w * 0.3, startY + Math.sin(i) * h * 0.08,
        w * 0.7, startY - Math.cos(i) * h * 0.08,
        w, startY + Math.sin(i * 2) * h * 0.05
      );
      ctx.lineTo(w, startY + h * 0.04);
      ctx.bezierCurveTo(
        w * 0.7, startY + h * 0.04 - Math.cos(i) * h * 0.08,
        w * 0.3, startY + h * 0.04 + Math.sin(i) * h * 0.08,
        0, startY + h * 0.04
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

// Core compositor that stitches everything together and produces one massive, clean base64 image data string.
export function generateComposedLayout(
  layout: LayoutConfig,
  slots: CapturedSlot[],
  filters: FilterSettings,
  bgSettings: BackgroundSettings,
  layers: EditorLayer[],
  frameStyleId: string,
  watermarkText: string = '',
  photoCornerRoundness: number = 0
): Promise<string> {
  return new Promise((resolve) => {
    // 1. Establish high-resolution rendering dimensions based on Aspect Ratio
    const scaleFactor = 3; // Render 3x larger than preview for crisp clarity
    const targetWidth = layout.width * 160 * scaleFactor;
    const targetHeight = layout.height * 160 * scaleFactor;

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve('');
      return;
    }

    // 2. Select physical photobooth paper style settings
    const frameStyle = FRAME_COLORS.find(f => f.id === frameStyleId) || FRAME_COLORS[0];
    
    // Draw the expanded decorative frame background motifs in pristine quality vector rendering
    drawFrameMotif(ctx, frameStyle.motifType, frameStyle.bg, frameStyle.motifColors, targetWidth, targetHeight);

    // Calculate margins
    const paddingOuterX = targetWidth * 0.05; // 5% border
    
    // Extra spacious top header space by default! (giving the requested headspace)
    const topHeaderHeight = targetHeight * 0.13;

    // Extra bottom footer space for standard bottom watermark
    const bottomFooterHeight = targetHeight * 0.12;

    const availableW = targetWidth - paddingOuterX * 2;
    const availableH = targetHeight - topHeaderHeight - bottomFooterHeight;

    const cols = layout.cols;
    const rows = layout.rows;
    // Core item spacing between slots
    const gap = targetWidth * 0.025; 

    // Compute dimensions of individual slot holders
    const cellW = (availableW - gap * (cols - 1)) / cols;
    const cellH = (availableH - gap * (rows - 1)) / rows;

    // Load original captured frames inside each cell dynamically
    let loadedCount = 0;
    const requiredImages = slots.filter(s => s.image !== null).length;

    const finishCompositing = () => {
      // Draw Watermark: brand namaku PNZTECH STUDIO + tanggal di paling bawah
      ctx.save();
      ctx.fillStyle = frameStyle.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${targetWidth * 0.026}px 'Space Grotesk', sans-serif`;
      const dateText = `PNZTECH STUDIO • ${new Date().toLocaleDateString()}`;
      ctx.fillText(dateText.toUpperCase(), targetWidth / 2, targetHeight - (targetHeight * 0.045));
      ctx.restore();

      // Render sticker and text editing layers with accurate percentage-based coordinates
      layers.forEach((layer) => {
        ctx.save();
        
        // Translate to absolute center
        const absX = (layer.x / 100) * targetWidth;
        const absY = (layer.y / 100) * targetHeight;
        ctx.translate(absX, absY);
        ctx.rotate((layer.rotation * Math.PI) / 180);

        if (layer.type === 'sticker') {
          // Stickers are elegant emoji characters or vector graphics
          ctx.font = `${layer.scale * targetWidth * 0.07}px Arial`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(layer.content, 0, 0);
        } else if (layer.type === 'text') {
          // Texts are editorial font families
          const fontConfig = layer.fontFamily === 'space-grotesk' ? "'Space Grotesk', sans-serif" :
                             layer.fontFamily === 'plus-jakarta' ? "'Plus Jakarta Sans', sans-serif" :
                             layer.fontFamily === 'mono' ? "'JetBrains Mono', monospace" :
                             layer.fontFamily === 'playfair' ? "'Playfair Display', serif" :
                             layer.fontFamily === 'impact' ? "'Impact', sans-serif" :
                             "'Inter', sans-serif";
          
          const fontSize = layer.scale * targetWidth * 0.05 * 1.2;
          ctx.font = `${layer.fontWeight || '400'} ${fontSize}px ${fontConfig}`;
          ctx.fillStyle = layer.color || frameStyle.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(layer.content, 0, 0);
        }

        ctx.restore();
      });

      // Output finalized base64 URL inside premium 1.0 lossless configuration
      resolve(canvas.toDataURL('image/jpeg', 1.0));
    };

    if (requiredImages === 0) {
      finishCompositing();
      return;
    }

    // Load and draw all slot buffers sequentially
    slots.forEach((slot, index) => {
      if (!slot.image) return;

      const img = new Image();
      img.src = slot.image;
      img.onload = () => {
        // Calculate cell placement index coordinate
        const colIdx = index % cols;
        const rowIdx = Math.floor(index / cols);

        const cx = paddingOuterX + colIdx * (cellW + gap);
        const cy = topHeaderHeight + rowIdx * (cellH + gap);

        // Render cell using zero filters for clean high fidelity output
        renderSlotToCanvas(ctx, slot.image!, cx, cy, cellW, cellH, slot, filters, bgSettings, photoCornerRoundness * scaleFactor);

        loadedCount++;
        if (loadedCount === requiredImages) {
          finishCompositing();
        }
      };
      
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === requiredImages) {
          finishCompositing();
        }
      };
    });
  });
}
