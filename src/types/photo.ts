import type { BorderConfig, ShadowConfig } from './style';

export interface PhotoAdjustment {
  panX: number; // -100 to 100, percentage offset
  panY: number;
  zoom: number; // 0.1 to 5
  rotation: number; // degrees
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
}

export interface PhotoAsset {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  fileName: string;
  fileSize: number; // bytes
}

export interface SlotInstance {
  slotId: string;
  photoAssetId: string | null;
  adjustment: PhotoAdjustment;
  borderOverride?: BorderConfig | null; // null/undefined = use style.slotBorder
  shadowOverride?: ShadowConfig | null; // null/undefined = use style.slotShadow
  cornerRadiusOverride?: number | null; // null/undefined = use style.cornerRadius
}
