export const colors = {
  // Brand Colors (Oxford Suites Makati FTMS)
  maroon: '#861a2b',
  maroonDark: '#5e1220',
  maroonActive: '#4a0e19',
  burgundy: '#861a2b',
  burgundyPressed: '#4a0e19',
  burgundySoft: '#fbf0f2',
  gold: '#d8a84e',
  goldLight: '#fef7e9',
  goldDark: '#b8860b',

  // Surfaces & Backgrounds
  canvas: '#f8f5ef',
  surface: '#ffffff',
  surfaceSubtle: '#faf7f2',
  surfaceElevated: '#ffffff',
  surfaceSunken: '#f0ede6',
  ivory: '#faf6f1',

  // Typography
  ink: '#2b2521',
  inkLight: '#433c37',
  muted: '#75675e',
  mutedLight: '#9a8b80',

  // Borders & Dividers
  border: '#e5ddd4',
  borderSubtle: '#eee7df',
  borderStrong: '#c8bcaf',

  // Status & Feedback
  positive: '#166534',
  positiveBg: '#ecfdf5',
  positiveBorder: '#bbf7d0',
  warning: '#854d0e',
  warningBg: '#fffbeb',
  warningBorder: '#fef08a',
  danger: '#991b1b',
  dangerBg: '#fef2f2',
  dangerBorder: '#fecaca',
  info: '#1e40af',
  infoBg: '#eff6ff',
  infoBorder: '#bfdbfe',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  hero: 36,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 9999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#2b2521',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#2b2521',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  modal: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;
