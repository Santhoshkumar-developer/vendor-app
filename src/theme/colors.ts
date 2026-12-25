/**
 * PackerSolutions Partner Design System
 * Exact Blinkit Partner App tokens from Stitch:
 * - Blinkit Yellow (#F8CB46) primary actions & KPI highlights
 * - Deep Charcoal (#18181B) dark headers & hero summary cards
 * - Blinkit Emerald Green (#0C831F / #E8F5E9) active, approved & accept states
 * - Coral Red (#E23744 / #BB162C / #FDECEC) reject & cancellation states
 * - Soft Cool Gray (#F4F6F8) canvas with Pure White (#FFFFFF) cards & #E5E7EB borders
 */
export const Colors = {
  // Stitch Design System Canonical Tokens
  primary: '#F8CB46',
  onPrimary: '#18181B',
  primaryHover: '#EDC13D',
  primarySoft: '#FFEFCE',
  onPrimarySoft: '#3D2E00',

  darkSurface: '#18181B',
  onDarkSurface: '#FFFFFF',
  darkSurfaceElevated: '#27272A',
  onDarkSurfaceMuted: '#C4C7C9',

  success: '#0C831F',
  onSuccess: '#FFFFFF',
  successContainer: '#E8F5E9',
  onSuccessContainer: '#003907',

  coralRed: '#E23744',
  danger: '#BB162C',
  onDanger: '#FFFFFF',
  dangerContainer: '#FDECEC',
  onDangerContainer: '#680011',

  warning: '#B56100',
  onWarning: '#060606',
  warningAccent: '#D97707',
  warningContainer: '#FFEDE3',
  onWarningContainer: '#4D2600',

  surface: '#FFFFFF',
  canvas: '#F4F6F8',
  surfaceSubtle: '#EFF1F3',
  onSurface: '#18181B',
  onSurfaceMuted: '#5C5F61',
  outline: '#E5E7EB',
  outlineStrong: '#C4C7C9',

  // Compatibility Aliases for Existing Components
  royalBlue: '#18181B',
  royalBlueDeep: '#18181B',
  royalBlueMid: '#27272A',
  electricLime: '#F8CB46',
  electricLimeHover: '#EDC13D',
  electricLimeText: '#18181B',

  navyDeep: '#18181B',
  navyElevated: '#27272A',
  brandBlue: '#18181B',
  brandBlueDark: '#18181B',
  brandBlueLight: '#FFEFCE',
  brandBlueSoft: '#FFEFCE',
  indigoAccent: '#3D2E00',

  amberGold: '#F8CB46',
  amberDark: '#B56100',
  amberLight: '#FFEDE3',
  amberBorder: '#F8CB46',
  bronzeBadgeBg: '#27272A',
  bronzeBadgeText: '#F8CB46',
  bronzeIcon: '#F8CB46',

  emerald: '#0C831F',
  emeraldDark: '#0C831F',
  emeraldLight: '#E8F5E9',
  rose: '#E23744',
  roseDark: '#BB162C',
  roseLight: '#FDECEC',
  orangeTag: '#B56100',
  orangeTagBg: '#FFEDE3',

  background: '#F4F6F8',
  surfaceMuted: '#EFF1F3',
  border: '#E5E7EB',
  borderSubtle: '#EFF1F3',
  textPrimary: '#18181B',
  textSecondary: '#5C5F61',
  textMuted: '#5C5F61',
  white: '#FFFFFF',
};

export const Shadows = {
  card: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
};
