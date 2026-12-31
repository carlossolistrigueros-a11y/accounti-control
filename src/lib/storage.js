export const STORAGE_KEY = 'accounti_control_state_v1';

export const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

export const fmtNum = (n) => {
  const val = r2(n);
  const abs = Math.abs(val);
  const [intPart, decPart] = abs.toFixed(2).split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${val < 0 ? '-' : ''}${groupedInt},${decPart}`;
};

export const fmtMoney = (n, currency = '$') => {
  const val = r2(n);
  if (val < 0) return `(${currency}${fmtNum(Math.abs(val))})`;
  return `${currency}${fmtNum(val)}`;
};

export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function computeAge(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 120 ? age : null;
}

export function defaultState() {
  return {
    onboarded: false,
    profile: {
      name: '',
      birthDate: '',
      countryCode: 'CR',
      countryName: 'Costa Rica',
      accentColor: '#1d4ed8'
    },
    activeBusinessId: null,
    businesses: [],
    settings: {
      theme: 'system', // 'system' | 'light' | 'dark'
      haptics: true
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    const merged = {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      businesses: Array.isArray(parsed.businesses) ? parsed.businesses : []
    };
    if (merged.businesses.length > 0 && !merged.businesses.some((b) => b.id === merged.activeBusinessId)) {
      merged.activeBusinessId = merged.businesses[0].id;
    }
    return merged;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function resetStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
