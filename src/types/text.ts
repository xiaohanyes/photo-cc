import type { ShadowConfig } from './style';

export type TextOverlayType = 'text' | 'label';

export interface TextStyle {
  fontFamily: string;
  fontSize: number; // px at 100% canvas scale
  fontWeight: number; // 100-900
  color: string;
  textAlign: 'left' | 'center' | 'right';
  strokeColor: string;
  strokeWidth: number;
  shadow: ShadowConfig | null;
  backgroundColor: string;
  padding: number;
  borderRadius: number;
  borderColor: string; // box border color, 'transparent' = no border
  borderWidth: number; // box border width, 0 = no border
}

export interface TextOverlay {
  id: string;
  type: TextOverlayType;
  content: string;
  x: number; // 0-100 percentage
  y: number;
  width: number; // percentage, 0 = auto-fit content
  rotation: number; // degrees
  /** port 03: unified layer stack — shared numbering with FreePlacementItem.zIndex */
  zIndex: number;
  style: TextStyle;
  labelPreset?: string; // preset id, only meaningful when type='label'
}
