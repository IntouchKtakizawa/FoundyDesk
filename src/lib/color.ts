/** Small colour helpers used by the editor, templates, and theming. */

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
}

export function normalizeHex(value: string, fallback = '#FF7A00'): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [r, g, b] = trimmed.slice(1);
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex, '#FF7A00').slice(1);
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function toHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
}

/** Positive percent lightens towards white, negative darkens towards black. */
export function shadeColor(hex: string, percent: number): string {
  const [r, g, b] = hexToRgb(hex);
  const target = percent >= 0 ? 255 : 0;
  const amount = Math.min(1, Math.abs(percent) / 100);
  return `#${toHex(r + (target - r) * amount)}${toHex(g + (target - g) * amount)}${toHex(
    b + (target - b) * amount,
  )}`.toUpperCase();
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function contrastText(hex: string): '#0B0B0F' | '#FFFFFF' {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.55 ? '#0B0B0F' : '#FFFFFF';
}

/** A pleasant gradient derived from one brand colour. */
export function gradientForColor(hex: string): { from: string; to: string } {
  const base = normalizeHex(hex);
  return { from: shadeColor(base, 14), to: shadeColor(base, -34) };
}

export const COLOR_SWATCHES = [
  '#FF7A00', '#F43F5E', '#EC4899', '#A855F7', '#6366F1', '#3B82F6', '#0EA5E9', '#06B6D4',
  '#14B8A6', '#22C55E', '#84CC16', '#EAB308', '#F59E0B', '#64748B', '#1F2937', '#FFFFFF',
];
