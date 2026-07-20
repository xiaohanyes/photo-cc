export type ExportAspectRatio = 'auto' | '1:1' | '3:4' | '9:16' | '16:9' | '4:3' | '3:2' | 'A4' | 'A5' | 'A4H' | 'A5H' | 'custom';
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

/** Fallback ratio for 'auto' when the canvas has no image yet. */
export const AUTO_FALLBACK_RATIO: [number, number] = [4, 3];

/** Minimal structural slice of Project needed to resolve the 'auto' ratio (avoids circular import). */
interface AutoRatioSource {
  freePlacementItems: { photoAssetId: string }[];
  photoAssets: { id: string; width: number; height: number }[];
}

/**
 * Resolve the 'auto' aspect ratio from a project: follows the first image on the
 * canvas (insertion order); falls back to 4:3 when the canvas is empty.
 * Padding is uniform in % on both axes, so the canvas ratio equals the image ratio.
 */
export function projectAutoRatio(p: AutoRatioSource | null | undefined): [number, number] {
  const first = p?.freePlacementItems[0];
  if (first) {
    const asset = p.photoAssets.find((a) => a.id === first.photoAssetId);
    if (asset && asset.width > 0 && asset.height > 0) return [asset.width, asset.height];
  }
  return AUTO_FALLBACK_RATIO;
}

/** Returns [width, height] in pixels for the editing canvas (short edge = 1080). */
export function editingCanvasSize(cfg: ExportConfig, autoRatio?: [number, number]): [number, number] {
  return resolveExportSizeAt(cfg, EDITING_SHORT_EDGE, autoRatio);
}

/** Returns [width, height] in pixels for given aspect ratio + resolution (short edge). */
export function resolveExportSize(cfg: ExportConfig, autoRatio?: [number, number]): [number, number] {
  const shortEdge = cfg.resolution === '1080' ? 1080 : cfg.resolution === '2048' ? 2048 : 4096;
  return resolveExportSizeAt(cfg, shortEdge, autoRatio);
}

function resolveExportSizeAt(cfg: ExportConfig, shortEdge: number, autoRatio?: [number, number]): [number, number] {
  const [rw, rh] = cfg.aspectRatio === 'auto'
    ? autoRatio ?? AUTO_FALLBACK_RATIO
    : cfg.aspectRatio === 'custom' && cfg.customRatio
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
    case '3:4': return [3, 4];
    case '9:16': return [9, 16];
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
