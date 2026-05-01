import { Dimensions } from 'react-native';

export const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const Colors = {
  // Primary
  primary: '#C62828',
  primaryDark: '#8E0000',
  primaryLight: '#EF9A9A',
  primaryBg: '#FFF5F5',
  primaryMid: '#E53935',

  // Emergency
  emergency: '#FF1744',
  emergencyBg: '#FFF0F0',
  emergencyDark: '#D50000',

  // Status
  available: '#2E7D32',
  availableBg: '#E8F5E9',
  availableLight: '#A5D6A7',
  limited: '#F57F17',
  limitedBg: '#FFF8E1',
  limitedLight: '#FFE082',
  critical: '#C62828',
  criticalBg: '#FFEBEE',
  criticalLight: '#EF9A9A',

  // UI
  white: '#FFFFFF',
  background: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  border: '#E8ECF0',
  borderLight: '#F0F3F7',

  // Greys
  grey50: '#FAFAFA',
  grey100: '#F5F5F5',
  grey200: '#EEEEEE',
  grey300: '#E0E0E0',
  grey400: '#BDBDBD',
  grey500: '#9E9E9E',
  grey600: '#757575',
  grey700: '#616161',
  grey800: '#424242',
  grey900: '#212121',

  // Text
  text: '#0D1B2A',
  textSecondary: '#64748B',
  textLight: '#94A3B8',
  textInverse: '#FFFFFF',

  // Semantic
  success: '#1B5E20',
  successBg: '#E8F5E9',
  successMid: '#43A047',
  warning: '#E65100',
  warningBg: '#FFF3E0',
  warningMid: '#FB8C00',
  danger: '#B71C1C',
  dangerBg: '#FFEBEE',
  dangerMid: '#E53935',
  dangerLight: '#FFCDD2',
  info: '#0D47A1',
  infoBg: '#E3F2FD',
  infoMid: '#1976D2',

  // Overlay
  overlay: 'rgba(13,27,42,0.6)',
  overlayLight: 'rgba(13,27,42,0.3)',

  // Gradients (used as arrays)
  gradientPrimary: ['#C62828', '#E53935'] as string[],
  gradientEmergency: ['#B71C1C', '#FF1744'] as string[],
  gradientDark: ['#1A1A2E', '#16213E'] as string[],
  gradientSuccess: ['#1B5E20', '#2E7D32'] as string[],
};

export const Spacing = {
  xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20,
  xxl: 24, xxxl: 32, huge: 40, massive: 48, giant: 64,
};

export const Radius = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, full: 999,
};

export const FontSize = {
  xxs: 10, xs: 11, sm: 12, base: 13, md: 14, lg: 16, xl: 18,
  xxl: 20, xxxl: 24, huge: 28, massive: 32, display: 38, hero: 48,
};

export const FontWeight = {
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
  black: '900' as const,
};

export const Shadow = {
  xs: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 30,
    elevation: 16,
  },
  red: {
    shadowColor: '#C62828',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  emergency: {
    shadowColor: '#FF1744',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 14,
  },
};

export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const urgencyLevels = ['Critical', 'Urgent', 'Normal'] as const;
export type UrgencyLevel = typeof urgencyLevels[number];

export const urgencyConfig: Record<string, { color: string; bg: string; label: string; icon: string }> = {
  Critical: { color: Colors.critical, bg: Colors.criticalBg, label: 'Critical', icon: '🚨' },
  Urgent:   { color: Colors.limited,  bg: Colors.limitedBg,  label: 'Urgent',   icon: '⚠️' },
  Normal:   { color: Colors.available,bg: Colors.availableBg,label: 'Normal',   icon: '✅' },
};

export const bloodAvailabilityConfig: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  available: { label: 'Available',  color: Colors.available, bg: Colors.availableBg, dot: Colors.successMid },
  limited:   { label: 'Limited',    color: Colors.limited,   bg: Colors.limitedBg,   dot: Colors.warningMid },
  critical:  { label: 'Critical',   color: Colors.critical,  bg: Colors.criticalBg,  dot: Colors.dangerMid },
};

export function getBloodAvailability(units: number): 'available' | 'limited' | 'critical' {
  if (units >= 30) return 'available';
  if (units >= 10) return 'limited';
  return 'critical';
}
