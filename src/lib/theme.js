export const COLOR_THEMES = [
  { id: 'blue', name: 'Azul Control', hex: '#1d4ed8' },
  { id: 'teal', name: 'Esmeralda', hex: '#0f766e' },
  { id: 'slate', name: 'Grafito', hex: '#334155' },
  { id: 'green', name: 'Bosque', hex: '#15803d' },
  { id: 'cyan', name: 'Océano', hex: '#0891b2' },
  { id: 'orange', name: 'Terracota', hex: '#c2410c' },
  { id: 'pink', name: 'Rosa', hex: '#be185d' },
  { id: 'amber', name: 'Ámbar', hex: '#b45309' }
];

function hexToRgb(hex) {
  const clean = String(hex || '#1d4ed8').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 29, g: 78, b: 216 };
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function darkenHex(hex, factor = 0.24) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r * (1 - factor), g * (1 - factor), b * (1 - factor));
}

export function getContrastForeground(hex) {
  const { r, g, b } = hexToRgb(hex);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 165 ? '#0f172a' : '#ffffff';
}

export function applyAccentColor(hex) {
  const validHex = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#1d4ed8';
  const { r, g, b } = hexToRgb(validHex);
  const root = document.documentElement;
  root.style.setProperty('--primary', validHex);
  root.style.setProperty('--primary-dark', darkenHex(validHex, 0.24));
  root.style.setProperty('--primary-soft', `rgba(${r}, ${g}, ${b}, 0.13)`);
  root.style.setProperty('--primary-fg', getContrastForeground(validHex));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', validHex);
  return validHex;
}
