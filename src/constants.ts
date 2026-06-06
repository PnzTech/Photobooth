/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LayoutConfig, FilterSettings, CropSettings, BackgroundSettings } from './types';

export const LAYOUTS: LayoutConfig[] = [
  { id: 'single', name: '1 Foto Portrait (High-Res)', slots: 1, width: 4, height: 5, cols: 1, rows: 1 },
  { id: 'two-photos', name: '2 Foto Bersusun (High-Res)', slots: 2, width: 4, height: 6, cols: 1, rows: 2 },
  { id: 'four-grid', name: '4 Foto Grid Klasik (High-Res)', slots: 4, width: 4, height: 4, cols: 2, rows: 2 },
  { id: 'four-strip', name: '4 Foto Film Strip (High-Res)', slots: 4, width: 2, height: 7, cols: 1, rows: 4 },
  { id: 'six-strip', name: '6 Foto Studio Grid (High-Res)', slots: 6, width: 3, height: 5, cols: 2, rows: 3 }
];

export const DEFAULT_FILTERS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  exposure: 100,
  sharpness: 0,
  skinSmoothing: 0
};

export const DEFAULT_CROP: CropSettings = {
  zoom: 1.0,
  panX: 0,
  panY: 0,
  rotate: 0,
  flipH: false,
  flipV: false
};

export const DEFAULT_BG: BackgroundSettings = {
  blur: false,
  bgUrl: null,
  customBgUrl: null
};

export const FONTS = [
  { id: 'sans', name: 'Inter (Bersih)', style: 'font-sans' },
  { id: 'space-grotesk', name: 'Space Grotesk (Tekno)', style: 'font-space-grotesk' },
  { id: 'plus-jakarta', name: 'Plus Jakarta (Elegan)', style: 'font-plus-jakarta' },
  { id: 'mono', name: 'JetBrains Mono (Digital)', style: 'font-mono' },
  { id: 'playfair', name: 'Playfair Display (Klasik)', style: 'font-serif' }
];

export type MotifType =
  | 'solid'
  | 'polka-dot'
  | 'polka-dot-mint'
  | 'vaporwave-grid'
  | 'cosmic-stars'
  | 'chessboard'
  | 'marble'
  | 'sweetheart'
  | 'cheetah'
  | 'daisy'
  | 'golden-stripes'
  | 'cherry-blossom'
  | 'retro-wave'
  | 'vintage-stars'
  | 'zebra';

export interface FrameStyleConfig {
  id: string;
  name: string;
  bg: string;
  text: string;
  border: string;
  motifType: MotifType;
  motifColors?: string[];
}

export const FRAME_COLORS: FrameStyleConfig[] = [
  {
    id: 'classic-white',
    name: 'Matte Putih Klasik',
    bg: '#FFFFFF',
    text: '#0F172A',
    border: 'border-slate-300',
    motifType: 'solid'
  },
  {
    id: 'premium-dark',
    name: 'Velvet Gelap Premium',
    bg: '#0F172A',
    text: '#F8FAFC',
    border: 'border-slate-800',
    motifType: 'solid'
  },
  {
    id: 'retro-polkadot-pink',
    name: 'Polka Pink Retro',
    bg: '#FFD1DC',
    text: '#5E3023',
    border: 'border-pink-300',
    motifType: 'polka-dot',
    motifColors: ['#FFFFFF']
  },
  {
    id: 'retro-polkadot-mint',
    name: 'Polka Mint Aestetik',
    bg: '#E8F8F5',
    text: '#1E463E',
    border: 'border-teal-200',
    motifType: 'polka-dot-mint',
    motifColors: ['#B2EBF2']
  },
  {
    id: 'cosmic-stars',
    name: 'Celestial Bintang',
    bg: '#0A0F1D',
    text: '#FCD34D',
    border: 'border-violet-950',
    motifType: 'cosmic-stars',
    motifColors: ['#FEF08A', '#38BDF8']
  },
  {
    id: 'vaporwave-grid',
    name: 'Vaporwave Neon Grid',
    bg: '#1A0B2E',
    text: '#F472B6',
    border: 'border-pink-800',
    motifType: 'vaporwave-grid',
    motifColors: ['#EC4899', '#06B6D4']
  },
  {
    id: 'chessboard-bw',
    name: 'Catur Hitam Putih',
    bg: '#18181B',
    text: '#FFFFFF',
    border: 'border-zinc-800',
    motifType: 'chessboard',
    motifColors: ['#FFFFFF', '#27272A']
  },
  {
    id: 'marble-stone',
    name: 'Marmer Elegan',
    bg: '#F8FAFC',
    text: '#334155',
    border: 'border-slate-300',
    motifType: 'marble',
    motifColors: ['#CBD5E1']
  },
  {
    id: 'sweetheart-blush',
    name: 'Cinta Sweetheart',
    bg: '#FFF1F2',
    text: '#BE123C',
    border: 'border-rose-200',
    motifType: 'sweetheart',
    motifColors: ['#FDA4AF', '#F33F5E']
  },
  {
    id: 'cheetah-safari',
    name: 'Cheetah Safari',
    bg: '#FEF3C7',
    text: '#451A03',
    border: 'border-amber-400',
    motifType: 'cheetah',
    motifColors: ['#D97706', '#451A03']
  },
  {
    id: 'daisy-botanical',
    name: 'Daisy Botanical Mint',
    bg: '#ECFDF5',
    text: '#065F46',
    border: 'border-emerald-200',
    motifType: 'daisy',
    motifColors: ['#FFFFFF', '#FCD34D']
  },
  {
    id: 'golden-stripes',
    name: 'Garis Emas Luxury',
    bg: '#111827',
    text: '#F59E0B',
    border: 'border-amber-900',
    motifType: 'golden-stripes',
    motifColors: ['#D97706', '#FEF08A']
  },
  {
    id: 'cherry-blossom-pink',
    name: 'Sakura Harajuku',
    bg: '#FFF0F5',
    text: '#FF69B4',
    border: 'border-pink-200',
    motifType: 'cherry-blossom',
    motifColors: ['#FFC0CB', '#FF1493']
  },
  {
    id: 'retro-wave-cyan',
    name: 'Synthwave Neon Wave',
    bg: '#0F051D',
    text: '#39FF14',
    border: 'border-purple-800',
    motifType: 'retro-wave',
    motifColors: ['#FF007F', '#00FFFF']
  },
  {
    id: 'vintage-stars-cream',
    name: 'Vintage Starry Cream',
    bg: '#FCF8F2',
    text: '#8B5A2B',
    border: 'border-yellow-200',
    motifType: 'vintage-stars',
    motifColors: ['#D2B48C', '#CD853F']
  },
  {
    id: 'zebra-safari-strip',
    name: 'Zebra Safari Strip',
    bg: '#FFFFFF',
    text: '#111111',
    border: 'border-zinc-300',
    motifType: 'zebra',
    motifColors: ['#222222', '#F3F4F6']
  }
];
