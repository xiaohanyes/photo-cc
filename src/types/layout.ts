import type { BorderConfig, ShadowConfig } from './style';

export interface GridSlot {
  id: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
}

export interface FreeformSlot {
  id: string;
  x: number; // 0-100
  y: number;
  width: number;
  height: number;
  /** Per-slot style overrides baked into the preset (may be null = use style theme) */
  borderOverride?: BorderConfig | null;
  shadowOverride?: ShadowConfig | null;
  cornerRadiusOverride?: number | null;
  /** Random rotation range in degrees, applied once at preset selection */
  randomRotation?: [number, number];
}

export interface BaseLayout {
  id: string;
  name: string;
  slotCount: number;
  aspectRatio: [number, number]; // [w, h], e.g. [16, 9]
}

export interface GridLayout extends BaseLayout {
  type: 'grid';
  rows: number;
  cols: number;
  slots: GridSlot[];
}

export interface FreeformLayout extends BaseLayout {
  type: 'freeform';
  slots: FreeformSlot[];
}

export type Layout = GridLayout | FreeformLayout;
export type LayoutType = Layout['type'];
