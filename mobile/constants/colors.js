// CrowdLens Design System Tokens
// Urban utility palette: restrained, readable, and consistent across every screen.

export const COLORS = {
  background: '#F7F8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F3EE',
  textPrimary: '#20251F',
  textSecondary: '#777E75',
  accent: '#526B50',
  accentLight: '#E9EFE5',
  accentText: '#FFFFFF',
  border: '#E8EBE5',

  // Dark surface for map overlays and selected contrast controls
  darkSurface: '#1E231D',
  darkText: '#F7F8F5',

  // Crowd level indicators
  quiet: '#4F9665',
  quietBg: '#EDF5EF',
  moderate: '#D7A642',
  moderateBg: '#FBF5E8',
  busy: '#E58B43',
  busyBg: '#FDF2E8',
  packed: '#D85E58',
  packedBg: '#FBECEB',

  // Neutral / insufficient data / semantic states
  unknown: '#8D948B',
  unknownBg: '#EFF1ED',
  error: '#D85E58',
  errorBg: '#FBECEB',
  success: '#4F9665',
  successBg: '#EDF5EF',
};

export const CROWD_META = {
  quiet: {
    key: 'quiet',
    label: 'Quiet',
    color: COLORS.quiet,
    background: COLORS.quietBg,
    score: 1,
    description: 'Plenty of space, little to no wait',
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    color: COLORS.moderate,
    background: COLORS.moderateBg,
    score: 2,
    description: 'Steady foot traffic, short wait',
  },
  busy: {
    key: 'busy',
    label: 'Busy',
    color: COLORS.busy,
    background: COLORS.busyBg,
    score: 3,
    description: 'Active crowd, noticeable waiting time',
  },
  packed: {
    key: 'packed',
    label: 'Packed',
    color: COLORS.packed,
    background: COLORS.packedBg,
    score: 4,
    description: 'Near capacity, long delays expected',
  },
  unknown: {
    key: 'unknown',
    label: 'No Data',
    color: COLORS.unknown,
    background: COLORS.unknownBg,
    score: null,
    description: 'Not enough recent reports to determine crowd conditions.',
  },
};

export const SPACING = { xs: 4, sm: 8, md: 12, base: 16, lg: 20, xl: 24, xxl: 32 };

export const RADIUS = { sm: 8, md: 12, lg: 16, pill: 999 };

export const TYPOGRAPHY = {
  screenTitle: { fontSize: 22, fontWeight: '600', lineHeight: 28, color: COLORS.textPrimary },
  sectionTitle: { fontSize: 16, fontWeight: '600', lineHeight: 22, color: COLORS.textPrimary },
  cardTitle: { fontSize: 15, fontWeight: '600', lineHeight: 20, color: COLORS.textPrimary },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 20, color: COLORS.textPrimary },
  bodyMedium: { fontSize: 14, fontWeight: '500', lineHeight: 20, color: COLORS.textPrimary },
  caption: { fontSize: 12, fontWeight: '500', lineHeight: 16, color: COLORS.textSecondary },
};
