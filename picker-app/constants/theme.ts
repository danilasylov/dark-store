import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export const pickerTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#FFFFFF', // High-contrast premium white
    accent: '#5A6B5D', // Dark green sage tint
    background: '#0F0F10', // Dark moody background
    surface: '#1C1C1E', // Dark grey cards
    outline: '#252528', // Subtle border lines
    error: '#EF4444', // Danger alert
    success: '#10B981', // Picker complete green
    text: '#FFFFFF',
    onSurface: '#FFFFFF',
    onSurfaceVariant: '#8E8E93',
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level1: '#1C1C1E',
      level2: '#252528',
    }
  },
  roundness: 3, // Premium rounded card styling
};

export const pickerLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#111827',
    accent: '#5A6B5D',
    background: '#F9FAFB',
    surface: '#FFFFFF',
    outline: '#E5E7EB',
    error: '#EF4444',
    success: '#10B981',
    text: '#111827',
    onSurface: '#111827',
    onSurfaceVariant: '#6B7280',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level1: '#FFFFFF',
      level2: '#F3F4F6',
    }
  },
  roundness: 3,
};
