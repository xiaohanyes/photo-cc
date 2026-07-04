export type ExportAspectRatio = '1:1' | '16:9' | '4:3' | '3:2' | 'A4' | 'A5' | 'A4H' | 'A5H' | 'custom';
export type ExportResolution = '1080' | '2048' | '4096';

export interface ExportConfig {
  aspectRatio: ExportAspectRatio;
  resolution: ExportResolution; // short edge in px: 1080 / 2048 / 4096
  /** When aspectRatio='custom', these define the ratio (e.g. 5:4) */
  customRatio?: [number, number];
  format: 'png' | 'jpeg' | 'webp';
  quality: number; // 0.01 - 1, only for jpeg/webp
}

/** Short edge in px used for the editing canvas. Fixed so preview stays smooth. */
export const EDITING_SHORT_EDGE = 1080;

/** Returns [width, height] in pixels for the editing canvas (short edge = 1080). */
export function editingCanvasSize(cfg: ExportConfig): [number, number] {
  return resolveExportSizeAt(cfg, EDITING_SHORT_EDGE);
}

/** Returns [width, height] in pixels for given aspect ratio + resolution (short edge). */
export function resolveExportSize(cfg: ExportConfig): [number, number] {
  const shortEdge = cfg.resolution === '1080' ? 1080 : cfg.resolution === '2048' ? 2048 : 4096;
  return resolveExportSizeAt(cfg, shortEdge);
}

function resolveExportSizeAt(cfg: ExportConfig, shortEdge: number): [number, number] {
  const [rw, rh] = cfg.aspectRatio === 'custom' && cfg.customRatio
    ? cfg.customRatio
    : ratioPair(cfg.aspectRatio);
  // Use [w, h] as-is; ratioPair defines each ratio with its intended orientation.
  // A4/A5 are defined as portrait ([210, 297] etc.), 16:9 as landscape ([16, 9]).
  const scale = shortEdge / Math.min(rw, rh);
  return [Math.round(rw * scale), Math.round(rh * scale)];
}

function ratioPair(r: ExportAspectRatio): [number, number] {
  switch (r) {
    case '1:1': return [1, 1];
    case '16:9': return [16, 9];
    case '4:3': return [4, 3];
    case '3:2': return [3, 2];
    case 'A4': return [210, 297]; // portrait
    case 'A5': return [148, 210]; // portrait
    case 'A4H': return [297, 210]; // landscape
    case 'A5H': return [210, 148]; // landscape
    default: return [1, 1];
  }
}
