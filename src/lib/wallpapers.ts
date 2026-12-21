export interface WallpaperPreset {
  id: string;
  name: string;
  mood: string;
  /** Full CSS background value (layered gradients, no external requests). */
  css: string;
  /** A single representative colour for swatches and fallbacks. */
  swatch: string;
  light?: boolean;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'ember-dusk',
    name: 'Ember Dusk',
    mood: 'Warm · signature',
    swatch: '#3a1d0b',
    css: [
      'radial-gradient(ellipse 70% 62% at 10% 92%, rgba(255, 122, 0, 0.46), transparent 62%)',
      'radial-gradient(ellipse 52% 54% at 92% 8%, rgba(139, 92, 246, 0.28), transparent 64%)',
      'radial-gradient(ellipse 45% 42% at 68% 96%, rgba(244, 63, 94, 0.2), transparent 70%)',
      'linear-gradient(145deg, #17141e 0%, #0c0b11 54%, #08080c 100%)',
    ].join(', '),
  },
  {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    mood: 'Cool · focused',
    swatch: '#0c2a2a',
    css: [
      'radial-gradient(ellipse 65% 55% at 14% 12%, rgba(45, 212, 191, 0.28), transparent 62%)',
      'radial-gradient(ellipse 55% 60% at 88% 28%, rgba(59, 130, 246, 0.32), transparent 64%)',
      'radial-gradient(ellipse 60% 50% at 54% 100%, rgba(16, 185, 129, 0.22), transparent 68%)',
      'linear-gradient(160deg, #0d141b 0%, #080c12 58%, #05070b 100%)',
    ].join(', '),
  },
  {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    mood: 'Calm · blue',
    swatch: '#0a2540',
    css: [
      'radial-gradient(ellipse 62% 58% at 82% 14%, rgba(56, 189, 248, 0.34), transparent 62%)',
      'radial-gradient(ellipse 58% 55% at 8% 78%, rgba(37, 99, 235, 0.42), transparent 64%)',
      'radial-gradient(ellipse 45% 40% at 50% 50%, rgba(14, 165, 233, 0.12), transparent 72%)',
      'linear-gradient(150deg, #0a1624 0%, #07101c 55%, #040810 100%)',
    ].join(', '),
  },
  {
    id: 'velvet-sky',
    name: 'Velvet Sky',
    mood: 'Bold · violet',
    swatch: '#2a1650',
    css: [
      'radial-gradient(ellipse 60% 55% at 16% 20%, rgba(192, 132, 252, 0.36), transparent 62%)',
      'radial-gradient(ellipse 62% 58% at 88% 82%, rgba(236, 72, 153, 0.3), transparent 64%)',
      'radial-gradient(ellipse 40% 40% at 62% 12%, rgba(99, 102, 241, 0.28), transparent 70%)',
      'linear-gradient(155deg, #17102d 0%, #0d091b 56%, #080611 100%)',
    ].join(', '),
  },
  {
    id: 'solar-flare',
    name: 'Solar Flare',
    mood: 'Energetic · amber',
    swatch: '#4a1e08',
    css: [
      'radial-gradient(ellipse 70% 58% at 50% 108%, rgba(255, 138, 0, 0.5), transparent 64%)',
      'radial-gradient(ellipse 48% 44% at 12% 12%, rgba(239, 68, 68, 0.3), transparent 66%)',
      'radial-gradient(ellipse 42% 42% at 90% 22%, rgba(250, 204, 21, 0.24), transparent 68%)',
      'linear-gradient(170deg, #1d1210 0%, #100b0a 58%, #080606 100%)',
    ].join(', '),
  },
  {
    id: 'northern-lights',
    name: 'Northern Lights',
    mood: 'Fresh · emerald',
    swatch: '#0c2c22',
    css: [
      'radial-gradient(ellipse 64% 50% at 20% 86%, rgba(16, 185, 129, 0.36), transparent 64%)',
      'radial-gradient(ellipse 52% 52% at 78% 14%, rgba(20, 184, 166, 0.3), transparent 64%)',
      'radial-gradient(ellipse 42% 44% at 92% 78%, rgba(132, 204, 22, 0.22), transparent 68%)',
      'linear-gradient(150deg, #0c1a17 0%, #070f0e 56%, #040908 100%)',
    ].join(', '),
  },
  {
    id: 'graphite',
    name: 'Graphite',
    mood: 'Quiet · monochrome',
    swatch: '#222226',
    css: [
      'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(255, 255, 255, 0.045), transparent 70%)',
      'linear-gradient(180deg, #121214 0%, #0c0c0e 100%)',
    ].join(', '),
  },
  {
    id: 'paper',
    name: 'Paper',
    mood: 'Light · neutral',
    swatch: '#f3f2f0',
    light: true,
    css: [
      'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(255, 255, 255, 0.9), transparent 70%)',
      'linear-gradient(180deg, #f5f4f2 0%, #eceae7 100%)',
    ].join(', '),
  },
  {
    id: 'warm-sand',
    name: 'Warm Sand',
    mood: 'Light · editorial',
    swatch: '#f2e6d8',
    light: true,
    css: [
      'radial-gradient(ellipse 70% 60% at 88% 8%, rgba(255, 160, 80, 0.46), transparent 62%)',
      'radial-gradient(ellipse 56% 56% at 8% 92%, rgba(252, 211, 170, 0.9), transparent 66%)',
      'radial-gradient(ellipse 45% 45% at 52% 48%, rgba(255, 255, 255, 0.72), transparent 72%)',
      'linear-gradient(145deg, #fbf4ec 0%, #f0e2d3 58%, #e7d5c4 100%)',
    ].join(', '),
  },
];

export const PRESET_IDS = new Set(WALLPAPER_PRESETS.map((preset) => preset.id));

export function getPreset(id: string): WallpaperPreset {
  return WALLPAPER_PRESETS.find((preset) => preset.id === id) ?? WALLPAPER_PRESETS[0];
}

/** CSS style for the coloured/gradient part of the background layer. */
export function presetStyle(id: string): { background: string } {
  return { background: getPreset(id).css };
}

export function isLightPreset(id: string): boolean {
  return Boolean(getPreset(id).light);
}
