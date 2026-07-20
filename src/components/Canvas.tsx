import { useRef, useCallback, useState, useEffect, forwardRef } from 'react';
import { useProjectStore } from '@/store/project';
import { editingCanvasSize } from '@/types';
import { getRenderOrder } from '@/types/layer';
import type {
  SlotInstance,
  PhotoAsset,
  GridSlot,
  FreeformSlot,
  Layout,
  StyleTheme,
  TextOverlay,
  BorderConfig,
  ShadowConfig,
  FreePlacementItem,
} from '@/types';

interface CanvasProps {
  onSelectText: (id: string) => void;
  onSelectSlot: (slotId: string) => void;
  onSelectFreeItem: (id: string) => void;
  canvasZoom: number;
  panOffset: { x: number; y: number };
  onPanOffsetChange: (offset: { x: number; y: number }) => void;
  onCanvasZoomChange: (zoom: number) => void;
  handToolActive: boolean;
  zoomToolActive: boolean;
}

export const Canvas = forwardRef<HTMLDivElement, CanvasProps>(function Canvas(
  { onSelectText, onSelectSlot, onSelectFreeItem, canvasZoom, panOffset, onPanOffsetChange, onCanvasZoomChange, handToolActive, zoomToolActive },
  forwardedRef,
) {
  const project = useProjectStore((s) => s.project);
  const styles = useProjectStore((s) => s.styles);
  const viewportRef = useRef<HTMLDivElement>(null);
  // Hand-tool panning state
  const panning = useRef(false);
  const panStart = useRef({ x: 0, y: 0, px: 0, py: 0 });

  // Zoom-tool drag state
  const zooming = useRef(false);
  const zoomStart = useRef({ x: 0, startZoom: 1, cx: 0, cy: 0, px: 0, py: 0 });

  const activeTool = handToolActive || zoomToolActive;

  // Hand tool / Zoom tool: intercept pointer events (capture phase)
  const handleWrapperPointerDownCapture = useCallback((e: React.PointerEvent) => {
    if (handToolActive) {
      e.preventDefault();
      e.stopPropagation();
      panning.current = true;
      panStart.current = { x: e.clientX, y: e.clientY, px: panOffset.x, py: panOffset.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);

      const onMove = (ev: PointerEvent) => {
        if (!panning.current) return;
        onPanOffsetChange({
          x: panStart.current.px + (ev.clientX - panStart.current.x),
          y: panStart.current.py + (ev.clientY - panStart.current.y),
        });
      };
      const onUp = () => {
        panning.current = false;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      return;
    }

    if (zoomToolActive) {
      e.preventDefault();
      e.stopPropagation();
      zooming.current = true;
      const wrapperRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      zoomStart.current = {
        x: e.clientX,
        startZoom: canvasZoom,
        cx: e.clientX - wrapperRect.left,
        cy: e.clientY - wrapperRect.top,
        px: panOffset.x,
        py: panOffset.y,
      };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);

      const onMove = (ev: PointerEvent) => {
        if (!zooming.current) return;
        const dx = ev.clientX - zoomStart.current.x;
        const newZoom = Math.max(0.05, Math.min(5, zoomStart.current.startZoom + dx * 0.005));
        const scale = newZoom / zoomStart.current.startZoom;
        // Zoom centered at the pointer-down position
        onPanOffsetChange({
          x: zoomStart.current.cx - (zoomStart.current.cx - zoomStart.current.px) * scale,
          y: zoomStart.current.cy - (zoomStart.current.cy - zoomStart.current.py) * scale,
        });
        onCanvasZoomChange(newZoom);
      };
      const onUp = () => {
        zooming.current = false;
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    }
  }, [handToolActive, zoomToolActive, panOffset, canvasZoom, onPanOffsetChange, onCanvasZoomChange]);

  if (!project) {
    return <div className="canvas-empty">请先选择模板</div>;
  }

  const style = styles.find((s) => s.id === project.styleId);
  const layout = useProjectStore.getState().layouts.find(
    (l) => l.id === project.layoutId,
  );

  if (!style || !layout) {
    return <div className="canvas-empty">模板数据异常</div>;
  }

  const customBg = project.customBackground;
  const isCustomImage = customBg?.startsWith('data:') ?? false;
  const styleBgValue = style.background.type !== 'gradient' ? style.background.value : null;
  const bgValue = customBg ?? styleBgValue;

  // When customBackground is a dataURL (uploaded image), CSS `background: <dataURL>`
  // is invalid — must use backgroundImage. Otherwise treat as color/gradient string.
  const backgroundStyle: React.CSSProperties = isCustomImage
    ? {
        backgroundImage: `url("${customBg}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }
    : { background: bgValue ?? '#fff' };

  const [editW, editH] = editingCanvasSize(project.exportConfig);
  const isGridMode = project.mode !== 'free' && layout.type === 'grid';

  return (
    <div
      className="canvas-wrapper"
      ref={viewportRef}
      style={{ cursor: handToolActive ? (panning.current ? 'grabbing' : 'grab') : zoomToolActive ? 'zoom-in' : undefined }}
      onPointerDownCapture={handleWrapperPointerDownCapture}
    >
      <div
        className="canvas-scaled-box"
        style={{
          width: `${editW * canvasZoom}px`,
          height: `${editH * canvasZoom}px`,
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
        }}
      >
        <div
          ref={forwardedRef}
          className="canvas-viewport"
          style={{
            width: `${editW}px`,
            height: `${editH}px`,
            transform: `scale(${canvasZoom})`,
            transformOrigin: 'top left',
            ...backgroundStyle,
            ...(isGridMode
              ? {
                  display: 'grid',
                  gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
                  gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
                }
              : { position: 'relative' }),
          }}
        >
        {project.mode === 'free' ? (
          getRenderOrder(project).map((item) => {
            if (!item.visible) return null;
            if (item.layerType === 'text') {
              const overlay = item as TextOverlay;
              return (
                <InteractiveTextOverlay
                  key={overlay.id}
                  overlay={overlay}
                  viewportRef={viewportRef}
                  onSelect={() => onSelectText(overlay.id)}
                  canvasScale={canvasZoom}
                  opacity={overlay.opacity}
                  locked={overlay.locked}
                />
              );
            }
            const photoItem = item as FreePlacementItem;
            return (
              <FreePlacementView
                key={photoItem.id}
                item={photoItem}
                viewportRef={viewportRef}
                style={style}
                photoAssets={project.photoAssets}
                onSelect={onSelectFreeItem}
                canvasScale={canvasZoom}
                opacity={photoItem.opacity}
                locked={photoItem.locked}
              />
            );
          })
        ) : (
          <>
            {project.slots.map((slot) => {
              const asset = project.photoAssets.find((a) => a.id === slot.photoAssetId);
              const slotDef = layout.slots.find((s) => s.id === slot.slotId);
              if (!slotDef) return null;
              return (
                <SlotView
                  key={slot.slotId}
                  slot={slot}
                  slotDef={slotDef}
                  layout={layout}
                  asset={asset ?? null}
                  style={style}
                  onSelectSlot={onSelectSlot}
                />
              );
            })}
            {project.textOverlays
              .slice()
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((overlay) => {
                if (!overlay.visible) return null;
                return (
                  <InteractiveTextOverlay
                    key={overlay.id}
                    overlay={overlay}
                    viewportRef={viewportRef}
                    onSelect={() => onSelectText(overlay.id)}
                    canvasScale={canvasZoom}
                    opacity={overlay.opacity}
                    locked={overlay.locked}
                  />
                );
              })}
          </>
        )}
        </div>
      </div>
    </div>
  );
});

/* ── SlotView ── */
function SlotView({
  slot,
  slotDef,
  layout,
  asset,
  style,
  onSelectSlot,
}: {
  slot: SlotInstance;
  slotDef: GridSlot | FreeformSlot;
  layout: Layout;
  asset: PhotoAsset | null;
  style: StyleTheme;
  onSelectSlot: (slotId: string) => void;
}) {
  const assignPhotoToSlot = useProjectStore((s) => s.assignPhotoToSlot);
  const addPhotoAsset = useProjectStore((s) => s.addPhotoAsset);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const border: BorderConfig = slot.borderOverride ?? style.slotBorder;
  const shadow: ShadowConfig | null = slot.shadowOverride ?? style.slotShadow;
  const cornerRadius = slot.cornerRadiusOverride ?? style.cornerRadius;
  const boxStyle = slotBoxStyle(slotDef, layout, style, border, shadow, cornerRadius);

  const handleClick = () => {
    if (!slot.photoAssetId) {
      fileInputRef.current?.click();
    } else {
      onSelectSlot(slot.slotId);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const id = crypto.randomUUID();
        addPhotoAsset({
          id,
          dataUrl: reader.result as string,
          width: img.width,
          height: img.height,
          fileName: file.name,
          fileSize: file.size,
        });
        assignPhotoToSlot(slot.slotId, id);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className={`slot ${asset ? 'filled' : 'empty'}`}
      style={boxStyle}
      onClick={handleClick}
      onDrop={(e) => {
        e.preventDefault();
        const assetId = e.dataTransfer.getData('text/plain');
        if (assetId) assignPhotoToSlot(slot.slotId, assetId);
      }}
      onDragOver={(e) => e.preventDefault()}
    >
      {asset ? (
        <img
          src={asset.dataUrl}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${slot.adjustment.panX}%, ${slot.adjustment.panY}%) scale(${slot.adjustment.zoom}) rotate(${slot.adjustment.rotation}deg)`,
            filter: `brightness(${100 + slot.adjustment.brightness}%) contrast(${100 + slot.adjustment.contrast}%) saturate(${100 + slot.adjustment.saturation}%)`,
          }}
        />
      ) : (
        <span className="slot-placeholder">点击或拖放照片到此处</span>
      )}
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
    </div>
  );
}

function slotBoxStyle(
  slotDef: GridSlot | FreeformSlot,
  layout: Layout,
  style: StyleTheme,
  border: BorderConfig,
  shadow: ShadowConfig | null,
  cornerRadius: number,
): React.CSSProperties {
  const borderCss = border.width > 0
    ? `${border.width}px ${border.style} ${border.color}`
    : '2px dashed #ccc';
  const shadowCss = shadow && (shadow.blur > 0 || shadow.spread > 0 || shadow.offsetX !== 0 || shadow.offsetY !== 0)
    ? `${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.spread}px ${shadow.color}`
    : 'none';

  if (layout.type === 'grid') {
    const gs = slotDef as GridSlot;
    return {
      gridRow: `${gs.row + 1} / span ${gs.rowSpan}`,
      gridColumn: `${gs.col + 1} / span ${gs.colSpan}`,
      borderRadius: cornerRadius,
      border: borderCss,
      boxShadow: shadowCss,
      overflow: 'hidden',
      cursor: 'pointer',
    };
  }

  const fs = slotDef as FreeformSlot;
  return {
    position: 'absolute',
    left: `${fs.x}%`,
    top: `${fs.y}%`,
    width: `${fs.width}%`,
    height: `${fs.height}%`,
    borderRadius: cornerRadius,
    border: borderCss,
    boxShadow: shadowCss,
    overflow: 'hidden',
    cursor: 'pointer',
  };
}

/* ── FreePlacementView ── */
type FreeDragMode = 'none' | 'move' | 'scale-nw' | 'scale-ne' | 'scale-sw' | 'scale-se' | 'scale-top' | 'scale-bottom' | 'scale-left' | 'scale-right' | 'rotate';

function FreePlacementView({
  item,
  viewportRef,
  style,
  photoAssets,
  onSelect,
  canvasScale,
  opacity,
  locked,
}: {
  item: FreePlacementItem;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  style: StyleTheme;
  photoAssets: PhotoAsset[];
  onSelect: (id: string) => void;
  canvasScale: number;
  opacity: number;
  locked: boolean;
}) {
  const updateFreeItem = useProjectStore((s) => s.updateFreeItem);
  const beginTransaction = useProjectStore((s) => s.beginTransaction);
  const endTransaction = useProjectStore((s) => s.endTransaction);
  const [mode, setMode] = useState<FreeDragMode>('none');
  // Holds the item snapshot captured at pointer-down. Do NOT overwrite on render —
  // mid-drag we read from this ref so the delta is computed against the original position.
  const dragStart = useRef({ x: 0, y: 0, item: item });

  const asset = photoAssets.find((a) => a.id === item.photoAssetId);
  const border: BorderConfig = item.borderOverride ?? style.slotBorder;
  const shadow: ShadowConfig | null = item.shadowOverride ?? style.slotShadow;
  const cornerRadius = item.cornerRadiusOverride ?? style.cornerRadius;

  const getViewportSize = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return { w: 1, h: 1 };
    // canvas-viewport is the scaled element; its layout box is the logical px size.
    // We want the unscaled (logical) dimensions for percentage calculations.
    const viewport = el.querySelector('.canvas-viewport') as HTMLElement | null;
    if (viewport) {
      return { w: viewport.offsetWidth, h: viewport.offsetHeight };
    }
    return { w: el.clientWidth, h: el.clientHeight };
  }, [viewportRef]);

  const imageAspect = asset && asset.height ? asset.width / asset.height : 1;

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, m: FreeDragMode) => {
      if (locked) return;
      e.stopPropagation();
      e.preventDefault();
      setMode(m);
      dragStart.current = { x: e.clientX, y: e.clientY, item };
      beginTransaction();

      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - dragStart.current.x) / canvasScale;
        const dy = (ev.clientY - dragStart.current.y) / canvasScale;
        const start = dragStart.current.item;
        const vp = getViewportSize();
        const pctX = (dx / vp.w) * 100;
        const pctY = (dy / vp.h) * 100;

        if (m === 'move') {
          updateFreeItem(start.id, {
            x: clamp(start.x + pctX, -50, 100),
            y: clamp(start.y + pctY, -50, 100),
          });
        } else if (m === 'scale-se') {
          const newW = Math.max(5, start.width + pctX);
          if (item.lockAspectRatio || item.fillMode !== 'stretch') {
            const vp = getViewportSize();
            const canvasAspect = vp.w / vp.h;
            updateFreeItem(start.id, { width: newW, height: (newW * canvasAspect) / imageAspect });
          } else {
            const newH = Math.max(5, start.height + pctY);
            updateFreeItem(start.id, { width: newW, height: newH });
          }
        } else if (m === 'scale-sw') {
          const newW = Math.max(5, start.width - pctX);
          const newX = start.x + (start.width - newW);
          if (item.lockAspectRatio || item.fillMode !== 'stretch') {
            const vp = getViewportSize();
            const canvasAspect = vp.w / vp.h;
            const newH = (newW * canvasAspect) / imageAspect;
            updateFreeItem(start.id, { x: newX, width: newW, height: newH });
          } else {
            const newH = Math.max(5, start.height + pctY);
            updateFreeItem(start.id, { x: newX, width: newW, height: newH });
          }
        } else if (m === 'scale-ne') {
          const newW = Math.max(5, start.width + pctX);
          if (item.lockAspectRatio || item.fillMode !== 'stretch') {
            const vp = getViewportSize();
            const canvasAspect = vp.w / vp.h;
            const newH = (newW * canvasAspect) / imageAspect;
            const newY = start.y + (start.height - newH);
            updateFreeItem(start.id, { y: newY, width: newW, height: newH });
          } else {
            const newH = Math.max(5, start.height - pctY);
            const newY = start.y + (start.height - newH);
            updateFreeItem(start.id, { y: newY, width: newW, height: newH });
          }
        } else if (m === 'scale-nw') {
          const newW = Math.max(5, start.width - pctX);
          const newX = start.x + (start.width - newW);
          if (item.lockAspectRatio || item.fillMode !== 'stretch') {
            const vp = getViewportSize();
            const canvasAspect = vp.w / vp.h;
            const newH = (newW * canvasAspect) / imageAspect;
            const newY = start.y + (start.height - newH);
            updateFreeItem(start.id, { x: newX, y: newY, width: newW, height: newH });
          } else {
            const newH = Math.max(5, start.height - pctY);
            const newY = start.y + (start.height - newH);
            updateFreeItem(start.id, { x: newX, y: newY, width: newW, height: newH });
          }
        } else if (m === 'scale-right') {
          updateFreeItem(start.id, { width: Math.max(5, start.width + pctX) });
        } else if (m === 'scale-left') {
          const newW = Math.max(5, start.width - pctX);
          updateFreeItem(start.id, { x: start.x + (start.width - newW), width: newW });
        } else if (m === 'scale-bottom') {
          updateFreeItem(start.id, { height: Math.max(5, start.height + pctY) });
        } else if (m === 'scale-top') {
          const newH = Math.max(5, start.height - pctY);
          updateFreeItem(start.id, { y: start.y + (start.height - newH), height: newH });
        } else if (m === 'rotate') {
          const cx = (start.x + start.width / 2) / 100 * vp.w * canvasScale;
          const cy = (start.y + start.height / 2) / 100 * vp.h * canvasScale;
          const sa = Math.atan2(dragStart.current.y - cy, dragStart.current.x - cx);
          const ca = Math.atan2(ev.clientY - cy, ev.clientX - cx);
          const deg = ((ca - sa) * 180) / Math.PI;
          updateFreeItem(start.id, { rotation: Math.round(start.rotation + deg) });
        }
      };

      const onUp = () => {
        setMode('none');
        endTransaction();
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    },
    [item, imageAspect, getViewportSize, updateFreeItem, beginTransaction, endTransaction, canvasScale],
  );

  const borderCss = border.width > 0
    ? `${border.width}px ${border.style} ${border.color}`
    : undefined;
  const shadowCss = shadow && (shadow.blur > 0 || shadow.spread > 0 || shadow.offsetX !== 0 || shadow.offsetY !== 0)
    ? `${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.spread}px ${shadow.color}`
    : undefined;

  const objectFit = item.fillMode === 'stretch' ? 'fill' : item.fillMode === 'contain' ? 'contain' : 'cover';

  return (
    <div
      className={`free-item ${mode !== 'none' ? 'free-item-active' : ''}`}
      onPointerDown={(e) => handlePointerDown(e, 'move')}
      onClick={(e) => {
        if (mode === 'none') {
          e.stopPropagation();
          onSelect(item.id);
        }
      }}
      style={{
        position: 'absolute',
        left: `${item.x}%`,
        top: `${item.y}%`,
        width: `${item.width}%`,
        height: `${item.height}%`,
        transform: `rotate(${item.rotation}deg)`,
        borderRadius: cornerRadius,
        border: borderCss,
        boxShadow: shadowCss,
        overflow: 'hidden',
        cursor: locked ? 'default' : (mode === 'move' ? 'grabbing' : 'grab'),
        userSelect: 'none',
        outline: mode !== 'none' ? '2px solid #007aff' : undefined,
        outlineOffset: '2px',
        opacity,
      }}
    >
      {asset && (
        <img
          src={asset.dataUrl}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: objectFit as React.CSSProperties['objectFit'],
            transform: `translate(${item.adjustment.panX}%, ${item.adjustment.panY}%) scale(${item.adjustment.zoom})`,
            filter: `brightness(${100 + item.adjustment.brightness}%) contrast(${100 + item.adjustment.contrast}%) saturate(${100 + item.adjustment.saturation}%)`,
          }}
        />
      )}
      {/* Corner handles */}
      {(['nw', 'ne', 'sw', 'se'] as const).map((h) => (
        <div
          key={h}
          className={`free-handle free-handle-${h}`}
          onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, `scale-${h}` as FreeDragMode); }}
        />
      ))}
      {/* Edge handles */}
      <div
        className="free-handle free-handle-top"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'scale-top'); }}
      />
      <div
        className="free-handle free-handle-bottom"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'scale-bottom'); }}
      />
      <div
        className="free-handle free-handle-left"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'scale-left'); }}
      />
      <div
        className="free-handle free-handle-right"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'scale-right'); }}
      />
      {/* Rotation handle */}
      <div
        className="free-handle free-handle-rotate"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'rotate'); }}
      />
    </div>
  );
}

/* ── InteractiveTextOverlay (unchanged logic + transactional undo) ── */
type DragMode = 'none' | 'move' | 'rotate' | 'scale';

function InteractiveTextOverlay({
  overlay,
  viewportRef,
  onSelect,
  canvasScale,
  opacity,
  locked,
}: {
  overlay: TextOverlay;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  canvasScale: number;
  opacity: number;
  locked: boolean;
}) {
  const updateTextOverlay = useProjectStore((s) => s.updateTextOverlay);
  const beginTransaction = useProjectStore((s) => s.beginTransaction);
  const endTransaction = useProjectStore((s) => s.endTransaction);
  const [mode, setMode] = useState<DragMode>('none');
  const dragStart = useRef({ x: 0, y: 0, startX: 0, startY: 0, startVal: 0 });

  const getViewportSize = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return { w: 1, h: 1 };
    const viewport = el.querySelector('.canvas-viewport') as HTMLElement | null;
    if (viewport) return { w: viewport.offsetWidth, h: viewport.offsetHeight };
    return { w: el.clientWidth, h: el.clientHeight };
  }, [viewportRef]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, m: DragMode) => {
      if (locked) return;
      e.stopPropagation();
      e.preventDefault();
      setMode(m);
      beginTransaction();

      if (m === 'move') {
        dragStart.current = { x: e.clientX, y: e.clientY, startX: overlay.x, startY: overlay.y, startVal: 0 };
      } else if (m === 'rotate') {
        dragStart.current = { x: e.clientX, y: e.clientY, startX: 0, startY: 0, startVal: overlay.rotation };
      } else {
        dragStart.current = { x: e.clientX, y: e.clientY, startX: 0, startY: 0, startVal: overlay.style.fontSize };
      }

      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - dragStart.current.x) / canvasScale;
        const dy = (ev.clientY - dragStart.current.y) / canvasScale;
        const vp = getViewportSize();

        if (m === 'move') {
          const pctX = (dx / vp.w) * 100;
          const pctY = (dy / vp.h) * 100;
          const nx = clamp(dragStart.current.startX + pctX, 0, 100);
          const ny = clamp(dragStart.current.startY + pctY, 0, 100);
          updateTextOverlay(overlay.id, { x: nx, y: ny });
        } else if (m === 'rotate') {
          const cx = (overlay.x / 100) * vp.w;
          const cy = (overlay.y / 100) * vp.h;
          // For angle calc, use raw client coords (rotation is scale-invariant)
          const sa = Math.atan2(dragStart.current.y - cy * canvasScale, dragStart.current.x - cx * canvasScale);
          const ca = Math.atan2(ev.clientY - cy * canvasScale, ev.clientX - cx * canvasScale);
          const deg = ((ca - sa) * 180) / Math.PI;
          updateTextOverlay(overlay.id, { rotation: Math.round(dragStart.current.startVal + deg) });
        } else if (m === 'scale') {
          const dist = Math.sqrt(dx * dx + dy * dy);
          const scaleDir = dy > 0 ? 1 : -1;
          const newSize = Math.round(dragStart.current.startVal + dist * 0.5 * scaleDir);
          updateTextOverlay(overlay.id, {
            style: { ...overlay.style, fontSize: clamp(newSize, 8, 200) },
          });
        }
      };

      const onUp = () => {
        setMode('none');
        endTransaction();
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
      };

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    },
    [overlay, getViewportSize, updateTextOverlay, beginTransaction, endTransaction, canvasScale],
  );

  const s = overlay.style;
  const borderCss = s.borderWidth > 0 && s.borderColor !== 'transparent'
    ? `${s.borderWidth}px solid ${s.borderColor}`
    : undefined;

  return (
    <div
      className={`text-overlay ${mode !== 'none' ? 'text-overlay-active' : ''}`}
      onPointerDown={(e) => handlePointerDown(e, 'move')}
      onClick={(e) => {
        if (mode === 'none') {
          e.stopPropagation();
          onSelect();
        }
      }}
      style={{
        position: 'absolute',
        left: `${overlay.x}%`,
        top: `${overlay.y}%`,
        transform: `translate(-50%, -50%) rotate(${overlay.rotation}deg)`,
        fontFamily: s.fontFamily,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        color: s.color,
        textAlign: s.textAlign,
        WebkitTextStroke: s.strokeWidth ? `${s.strokeWidth}px ${s.strokeColor}` : undefined,
        textShadow: s.shadow
          ? `${s.shadow.offsetX}px ${s.shadow.offsetY}px ${s.shadow.blur}px ${s.shadow.color}`
          : undefined,
        backgroundColor: s.backgroundColor,
        border: borderCss,
        padding: s.padding,
        borderRadius: s.borderRadius,
        whiteSpace: 'pre-wrap',
        cursor: locked ? 'default' : (mode === 'none' ? 'grab' : 'grabbing'),
        userSelect: 'none',
        outline: mode !== 'none' ? '2px solid #007aff' : undefined,
        opacity,
      }}
    >
      {overlay.content}
      <div
        className="text-handle rotate-handle"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'rotate'); }}
      />
      <div
        className="text-handle scale-handle"
        onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, 'scale'); }}
      />
    </div>
  );
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}
