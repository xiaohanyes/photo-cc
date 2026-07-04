import { domToBlob } from 'modern-screenshot';
import type { ExportConfig } from '@/types';
import { resolveExportSize, EDITING_SHORT_EDGE } from '@/types';

/**
 * Export the .canvas-viewport DOM node to an image Blob via SVG foreignObject.
 *
 * Unlike Canvas 2D hand-drawing, this routes through the browser's native CSS
 * engine, so box-shadow (including spread), filter, gradient, and transforms
 * render exactly as they appear in the editor.
 *
 * @param domNode  the .canvas-viewport element (logical px size, e.g. 1080 short edge)
 * @param cfg      export config (aspect ratio + resolution + format + quality)
 * @param bgColor  background color to use if DOM background is transparent
 */
export async function exportProject(
  domNode: HTMLElement,
  cfg: ExportConfig,
  bgColor: string | null,
): Promise<Blob> {
  const [exportW, exportH] = resolveExportSize(cfg);
  const scale = Math.min(exportW, exportH) / EDITING_SHORT_EDGE;

  // Mark node for export: CSS hides interaction handles and selection outlines.
  domNode.setAttribute('data-exporting', '');

  try {
    const blob = await domToBlob(domNode, {
      scale,
      width: domNode.offsetWidth,
      height: domNode.offsetHeight,
      backgroundColor: bgColor,
      // Override inline styles that would distort the screenshot:
      // - transform: scale(...) is for viewport fitting, not for export
      // - overflow: hidden would clip outer box-shadow halos
      style: {
        transform: 'none',
        overflow: 'visible',
      },
      type: mimeType(cfg.format),
      quality: cfg.format === 'png' ? undefined : cfg.quality,
    });
    if (!blob) throw new Error('截图失败：返回空 Blob');
    return blob;
  } finally {
    domNode.removeAttribute('data-exporting');
  }
}

function mimeType(format: ExportConfig['format']): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/png';
  }
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
