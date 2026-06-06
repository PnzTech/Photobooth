/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AppMode = 'photo' | 'gif' | 'boomerang';

export type SessionState =
  | 'idle'
  | 'preparing'
  | 'countdown'
  | 'capturing'
  | 'editing'
  | 'previewing'
  | 'exporting'
  | 'completed';

export type LayoutType = 'single' | 'two-photos' | 'four-grid' | 'four-strip' | 'six-strip';

export interface LayoutConfig {
  id: LayoutType;
  name: string;
  slots: number;
  width: number; // Aspect Ratio Width
  height: number; // Aspect Ratio Height
  cols: number;
  rows: number;
}

export interface FilterSettings {
  brightness: number;   // 50 to 150 (default 100)
  contrast: number;     // 50 to 150 (default 100)
  saturation: number;   // 0 to 200 (default 100)
  exposure: number;     // 50 to 150 (default 100)
  sharpness: number;    // 0 to 10 (default 0)
  skinSmoothing: number; // 0 to 100 (default 0)
}

export interface CropSettings {
  zoom: number;       // 1.0 to 3.0
  panX: number;       // -100 to 100 (percentage)
  panY: number;       // -100 to 100 (percentage)
  rotate: number;     // 0, 90, 180, 270 degrees
  flipH: boolean;
  flipV: boolean;
}

export interface BackgroundSettings {
  blur: boolean;
  bgUrl: string | null;       // preset bg or null
  customBgUrl: string | null; // uploaded base64 bg or null
}

export interface EditorLayer {
  id: string;
  type: 'text' | 'sticker';
  content: string; // text content or sticker icon
  x: number;       // relative percentage (0 to 100)
  y: number;       // relative percentage (0 to 100)
  scale: number;   // relative scale (0.1 to 3.0)
  rotation: number; // in degrees (0 to 360)
  fontFamily?: string;
  color?: string;
  fontWeight?: string;
}

export interface CapturedSlot {
  id: string;
  image: string | null; // base64 representation of original frame
  crop: CropSettings;
}

export interface GalleryItem {
  id: string;
  timestamp: string;
  type: AppMode;
  layout?: LayoutType;
  thumbnail: string; // base64
  fullAsset: string; // base64 or object URL
}

export interface HistoryState {
  layers: EditorLayer[];
  slots: CapturedSlot[];
  filters: FilterSettings;
}

