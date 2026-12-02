// Apariencia personal de Heph: color de acento y fondo (color o imagen).
// El tema se guarda por usuario en el servidor y se cachea para pintar la app
// al instante, antes de que responda /api/bootstrap.

import { fileUrl } from './config.js';

export const DEFAULT_THEME = { accent: '#5865f2', bg: '#0d0e14', image: '' };

export const THEME_PRESETS = [
  { id: 'violeta', name: 'Violeta', accent: '#5865f2', bg: '#0d0e14' },
  { id: 'oceano', name: 'Océano', accent: '#2f80ed', bg: '#07121c' },
  { id: 'bosque', name: 'Bosque', accent: '#23a55a', bg: '#07140d' },
  { id: 'atardecer', name: 'Atardecer', accent: '#f2803c', bg: '#150c07' },
  { id: 'rosa', name: 'Rosa', accent: '#eb459e', bg: '#160a12' },
  { id: 'fuego', name: 'Fuego', accent: '#ed4245', bg: '#150808' },
  { id: 'dorado', name: 'Dorado', accent: '#d9a52b', bg: '#141006' },
  { id: 'turquesa', name: 'Turquesa', accent: '#14b8a6', bg: '#061311' },
  { id: 'grafito', name: 'Grafito', accent: '#8b93a7', bg: '#0c0d10' }
];

const CACHE_KEY = 'heph_theme';
const HEX = /^#[0-9a-fA-F]{6}$/;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function hexToHsl(hex) {
  const value = String(hex || '').replace('#', '');
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h, s, l };
}

export function hslToHex(h, s, l) {
  const hue = ((h % 1) + 1) % 1;
  const sat = clamp(s, 0, 1);
  const light = clamp(l, 0, 1);
  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;
  const channel = (t) => {
    let value = t;
    if (value < 0) value += 1;
    if (value > 1) value -= 1;
    if (value < 1 / 6) return p + (q - p) * 6 * value;
    if (value < 1 / 2) return q;
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
    return p;
  };
  const toHex = (value) => Math.round(value * 255).toString(16).padStart(2, '0');
  return `#${toHex(channel(hue + 1 / 3))}${toHex(channel(hue))}${toHex(channel(hue - 1 / 3))}`;
}

function validImage(value) {
  const image = String(value || '').trim();
  if (!image || image.length > 600) return '';
  if (!/^(\/uploads\/[^\s"]+|https?:\/\/[^\s"]+)$/.test(image)) return '';
  return image;
}

export function normalizeTheme(raw) {
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw || '{}'); } catch { data = {}; }
  }
  if (!data || typeof data !== 'object') data = {};
  const accent = HEX.test(String(data.accent || '')) ? String(data.accent) : DEFAULT_THEME.accent;
  let bg = HEX.test(String(data.bg || '')) ? String(data.bg) : DEFAULT_THEME.bg;
  // La app mantiene texto claro: el fondo se limita a tonos oscuros para que
  // siempre se lea bien, conservando el color que eligió la persona.
  const bgHsl = hexToHsl(bg);
  bg = hslToHex(bgHsl.h, clamp(bgHsl.s, 0, 0.7), clamp(bgHsl.l, 0.035, 0.19));
  return { accent, bg, image: validImage(data.image) };
}

export function applyTheme(raw) {
  if (typeof document === 'undefined') return;
  const theme = normalizeTheme(raw);
  const root = document.documentElement;
  const bg = hexToHsl(theme.bg);
  const accent = hexToHsl(theme.accent);
  const accentL = clamp(accent.l, 0.42, 0.64);
  const sat = clamp(accent.s, 0.35, 1);

  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--bg-2', hslToHex(bg.h, bg.s, bg.l + 0.025));
  root.style.setProperty('--card', hslToHex(bg.h, bg.s * 0.92, bg.l + 0.055));
  root.style.setProperty('--card-2', hslToHex(bg.h, bg.s * 0.92, bg.l + 0.09));
  root.style.setProperty('--line', hslToHex(bg.h, Math.max(bg.s * 0.6, 0.08), bg.l + 0.135));
  root.style.setProperty('--accent', hslToHex(accent.h, sat, accentL));
  root.style.setProperty('--accent-hover', hslToHex(accent.h, sat, Math.max(0.3, accentL - 0.08)));
  root.style.setProperty('--accent-soft', hslToHex(accent.h, Math.min(1, sat + 0.1), 0.78));
  const r = parseInt(theme.accent.slice(1, 3), 16);
  const g = parseInt(theme.accent.slice(3, 5), 16);
  const b = parseInt(theme.accent.slice(5, 7), 16);
  root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);

  if (theme.image) {
    root.style.setProperty('--theme-image', `url("${fileUrl(theme.image)}")`);
    root.classList.add('has-theme-image');
  } else {
    root.style.removeProperty('--theme-image');
    root.classList.remove('has-theme-image');
  }
}

export function loadCachedTheme() {
  try {
    return normalizeTheme(localStorage.getItem(CACHE_KEY) || '');
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function cacheTheme(theme) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(normalizeTheme(theme))); } catch { /* sin espacio */ }
}

export function isDefaultTheme(theme) {
  const t = normalizeTheme(theme);
  return t.accent === DEFAULT_THEME.accent && t.bg === DEFAULT_THEME.bg && !t.image;
}

// Convierte una foto elegida en un JPEG liviano: un fondo no debe pesar varios MB.
export async function compressBackground(file, maxSide = 1920, quality = 0.82) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Elegí una imagen (JPG, PNG o WebP).');
  }
  let source;
  try {
    source = await createImageBitmap(file);
  } catch {
    throw new Error('No se pudo leer la imagen.');
  }
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#0d0e14';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  source.close?.();
  let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('No se pudo preparar la imagen.');
  if (blob.size > 1_200_000) {
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.68));
  }
  return new File([blob], 'fondo-heph.jpg', { type: 'image/jpeg' });
}
