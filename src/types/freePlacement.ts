import type { LayerItem } from './layer';

export type FillMode = 'cover' | 'contain' | 'stretch';

export interface FreePlacementItem extends LayerItem {
  id: string;
  photoAssetId: string;
  /** 0-100 percentage of canvas width/height, top-left corner */
  x: number;
  y: number;
  /** 0-100 percentage of canvas width/height */
  width: number;
  height: number;
  rotation: number; // degrees
  zIndex: number;
  fillMode: FillMode;
  lockAspectRatio: boolean; // when true, dragging corner keeps original image ratio
  adjustment: import('./photo').PhotoAdjustment;
  borderOverride?: import('./style').BorderConfig | null;
  shadowOverride?: import('./style').ShadowConfig | null;
  cornerRadiusOverride?: number | null;
}
