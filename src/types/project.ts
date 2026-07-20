import type { SlotInstance } from './photo';
import type { TextOverlay } from './text';
import type { ExportConfig } from './export';
import type { FreePlacementItem } from './freePlacement';

export type ProjectMode = 'grid' | 'freeform' | 'free';

/** Product scene: beautify = single-photo beautifier (1-slot at engine level), collage = multi-photo. */
export type Scene = 'beautify' | 'collage';

export interface CanvasSize {
  width: number; // px, editing reference resolution
  height: number;
}

export interface Project {
  id: string;
  /** User-visible project name (port 01). Optional for legacy/.pcc data; migration fills a default. */
  name?: string;
  scene: Scene;
  mode: ProjectMode;
  layoutId: string; // used in grid/freeform modes; ignored in free mode
  styleId: string;
  customBackground: string | null;
  slots: SlotInstance[]; // used in grid/freeform modes
  freePlacementItems: FreePlacementItem[]; // used in free mode
  textOverlays: TextOverlay[];
  photoAssets: import('./photo').PhotoAsset[];
  canvasSize: CanvasSize;
  exportConfig: ExportConfig;
  /** Beautify canvas padding, % of canvas per side (0–30). Undefined in collage. */
  beautifyPadding?: number;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_ADJUSTMENT: SlotInstance['adjustment'] = {
  panX: 0,
  panY: 0,
  zoom: 1,
  rotation: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
};

export const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  aspectRatio: '16:9',
  resolution: '2048',
  format: 'png',
  quality: 1,
};

export const DEFAULT_CANVAS_SIZE: CanvasSize = {
  width: 1280,
  height: 720,
};

/** Default beautify padding: 12% per side (image spans 76% — matches Ticket 01 hero layout). */
export const DEFAULT_BEAUTIFY_PADDING = 12;
