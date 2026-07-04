export interface BackgroundConfig {
  type: 'color' | 'gradient' | 'pattern' | 'image';
  value: string; // CSS color / gradient / dataUrl / pattern name
}

export interface BorderConfig {
  width: number;
  color: string;
  style: 'solid' | 'dashed' | 'dotted' | 'double';
}

export interface ShadowConfig {
  offsetX: number;
  offsetY: number;
  blur: number;
  spread: number;
  color: string;
}

export interface StyleTheme {
  id: string;
  name: string;
  background: BackgroundConfig;
  slotBorder: BorderConfig;
  slotShadow: ShadowConfig;
  cornerRadius: number;
  fontFamily: string;
  colorScheme: {
    primary: string;
    secondary: string;
    accent: string;
  };
  labelPreset?: string; // preset id from label presets
}
