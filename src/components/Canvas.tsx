import { useRef, useCallback, useState, useEffect, forwardRef } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';
import { editingCanvasSize, projectAutoRatio } from '@/types';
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
  /** port 03: id of the selected layer (free item or text) — panel→canvas sync highlight */
  selectedId?: string | null;
}

/* View zoom bounds relative to the fit baseline (fit = 100%). Port 02. */
const MIN_USER_ZOOM = 0.1;
const MAX_USER_ZOOM = 8;
const ZOOM_STEP = 1.25;

export const Canvas = forwardRef<HTMLDivElement, CanvasProps>(function Canvas(
  { onSelectText, onSelectSlot, onSelectFreeItem, selectedId = null },
  forwardedRef,
) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const styles = useProjectStore((s) => s.styles);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // ── Editing-viewport view state (port 02) ──
  // Zoom/pan is viewport-only state: not part of project data, so it never
  // enters the undo stack or persistence, and the exporter is unaffected
  // (it captures .canvas-viewport with a transform:none override).
  // userZoom is a multiplier on top of the ResizeObserver fit scale — 1 = fit.
  const [userZoom, setUserZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [handTool, setHandTool] = useState(false);
  const [spacePan, setSpacePan] = useState(false);
  const [panning, setPanning] = useState(false);
  // Mirror for event handlers (wheel/drag) that must read fresh values.
  const viewRef = useRef({ zoom: 1, pan: { x: 0, y: 0 } });

  const setView = useCallback((zoom: number, pan: { x: number; y: number }) => {
    viewRef.current = { zoom, pan };
    setUserZoom(zoom);
    setPanOffset(pan);
  }, []);

  // Zoom by `factor` keeping `center` (wrapper-center-relative px) fixed.
  // The scaled box is flex-centered then translated by pan, so its center is
  // wrapper-center + pan; scaling about the box center multiplies the
  // center→point distance by k, hence pan' = c - (c - pan) * k.
  const zoomAt = useCallback(
    (factor: number, center?: { x: number; y: number }) => {
      const { zoom, pan } = viewRef.current;
      const nz = clamp(zoom * factor, MIN_USER_ZOOM, MAX_USER_ZOOM);
      if (nz === zoom) return;
      const k = nz / zoom;
      const c = center ?? { x: 0, y: 0 };
      setView(nz, { x: c.x - (c.x - pan.x) * k, y: c.y - (c.y - pan.y) * k });
    },
    [setView],
  );

  const resetView = useCallback(() => setView(1, { x: 0, y: 0 }), [setView]);

  const aspectRatio = project?.exportConfig.aspectRatio;
  const customRatio = project?.exportConfig.customRatio?.join(',');
  // ticket 04: 'auto' follows the first canvas image — recompute scale when it changes
  const autoRatioKey = aspectRatio === 'auto' ? projectAutoRatio(project).join(',') : '';
  const hasProject = !!project;

  // Track available space to scale the logical canvas down to fit.
  // Re-run when aspect ratio changes so the scale recomputes for the new canvas shape.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const proj = useProjectStore.getState().project;
      if (!proj) return;
      const [editW, editH] = editingCanvasSize(proj.exportConfig, projectAutoRatio(proj));
      // Reserve space for padding (1.5rem each side) + shadow margin (~24px)
      const availW = el.clientWidth - 72;
      const availH = el.clientHeight - 72;
      const s = Math.min(availW / editW, availH / editH);
      setScale(s > 0 ? s : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspectRatio, customRatio, autoRatioKey]);

  // Canvas shape changed → the fit baseline is recomputed; snap the view back
  // to it so the new shape is fully visible. Port 02.
  useEffect(() => {
    setView(1, { x: 0, y: 0 });
  }, [aspectRatio, customRatio, autoRatioKey, setView]);

  // Ctrl/Cmd + wheel zooms at the cursor. Native listener with passive:false —
  // browsers mark wheel listeners passive by default, which would ignore
  // preventDefault and let the page pinch-zoom instead. Port 02.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.002), {
        x: e.clientX - rect.left - rect.width / 2,
        y: e.clientY - rect.top - rect.height / 2,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [hasProject, zoomAt]);

  // Keyboard: H toggles the hand tool, holding Space pans temporarily. Port 02.
  useEffect(() => {
    const isTyping = (el: EventTarget | null) => {
      const tag = (el as HTMLElement)?.tagName;
      return (
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
        (el as HTMLElement)?.isContentEditable
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') {
        // Leave Space alone on focused buttons (keyboard activation).
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') return;
        e.preventDefault();
        setSpacePan(true);
      } else if (e.key.toLowerCase() === 'h') {
        setHandTool((v) => !v);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePan(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  if (!project) {
    return <div className="canvas-empty">{t('selectTemplateFirst')}</div>;
  }

  const style = styles.find((s) => s.id === project.styleId);
  const layout = useProjectStore.getState().layouts.find(
    (l) => l.id === project.layoutId,
  );

  if (!style || !layout) {
    return <div className="canvas-empty">{t('templateDataError')}</div>;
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

  const [editW, editH] = editingCanvasSize(project.exportConfig, projectAutoRatio(project));
  const isGridMode = project.mode !== 'free' && layout.type === 'grid';

  // Effective view scale = ResizeObserver fit × user zoom (port 02).
  const effScale = scale * userZoom;
  const panModeActive = handTool || spacePan;

  // Hand tool / Space held: capture-phase pan so item drag handlers never fire.
  const handlePanPointerDown = (e: React.PointerEvent) => {
    if (!panModeActive || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    setPanning(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const p0 = viewRef.current.pan;
    const onMove = (ev: PointerEvent) => {
      setView(viewRef.current.zoom, {
        x: p0.x + (ev.clientX - startX),
        y: p0.y + (ev.clientY - startY),
      });
    };
    const onUp = () => {
      setPanning(false);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  };

  return (
    <>
    <div
      className="canvas-wrapper"
      ref={viewportRef}
      style={{ cursor: panModeActive ? (panning ? 'grabbing' : 'grab') : undefined }}
      onPointerDownCapture={handlePanPointerDown}
    >
      <div
        className="canvas-scaled-box"
        style={{
          width: `${editW * effScale}px`,
          height: `${editH * effScale}px`,
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
        }}
      >
        <div
          ref={forwardedRef}
          className="canvas-viewport"
          style={{
            width: `${editW}px`,
            height: `${editH}px`,
            transform: `scale(${effScale})`,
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
          <>
            {project.scene === 'beautify' &&
              project.freePlacementItems.length === 0 &&
              project.textOverlays.length === 0 && (
                <div className="beautify-empty-hint">{t('beautifyEmptyHint')}</div>
              )}
            {/* port 03: unified layer stack — photos and texts interleave by zIndex
                (DOM order = stacking order for absolutely positioned siblings). */}
            {[...project.freePlacementItems, ...project.textOverlays]
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((layer) =>
                'photoAssetId' in layer ? (
                  <FreePlacementView
                    key={layer.id}
                    item={layer}
                    viewportRef={viewportRef}
                    style={style}
                    photoAssets={project.photoAssets}
                    onSelect={onSelectFreeItem}
                    canvasScale={effScale}
                    selected={selectedId === layer.id}
                  />
                ) : (
                  <InteractiveTextOverlay
                    key={layer.id}
                    overlay={layer}
                    viewportRef={viewportRef}
                    onSelect={() => onSelectText(layer.id)}
                    canvasScale={effScale}
                    selected={selectedId === layer.id}
                  />
                ),
              )}
          </>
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
              .map((overlay) => (
                <InteractiveTextOverlay
                  key={overlay.id}
                  overlay={overlay}
                  viewportRef={viewportRef}
                  onSelect={() => onSelectText(overlay.id)}
                  canvasScale={effScale}
                  selected={selectedId === overlay.id}
                />
              ))}
          </>
        )}
        </div>
      </div>
    </div>
    {/* View tools: zoom out / current % (click = reset to fit) / zoom in / hand. Port 02. */}
    <div className="canvas-view-tools">
      <button className="fab fab-sm" onClick={() => zoomAt(1 / ZOOM_STEP)} title={t('zoomOut')}>
        −
      </button>
      <button className="fab fab-sm fab-zoom-pct" onClick={resetView} title={t('zoomResetTip')}>
        {Math.round(userZoom * 100)}%
      </button>
      <button className="fab fab-sm" onClick={() => zoomAt(ZOOM_STEP)} title={t('zoomIn')}>
        +
      </button>
      <span className="fab-divider" />
      <button
        className={`fab fab-sm ${handTool ? 'fab-active' : ''}`}
        onClick={() => setHandTool((v) => !v)}
        title={t('handToolTip')}
      >
        ✋
      </button>
    </div>
    </>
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
  const t = useT();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const border: BorderConfig = slot.borderOverride ?? style.slotBorder;
  const shadow: ShadowConfig | null = slot.shadowOverride ?? style.slotShadow;
  const cornerRadius = slot.cornerRadiusOverride ?? style.cornerRadius;
  const boxStyle = slotBoxStyle(slotDef, layout, style, border, shadow, cornerRadius, !!slot.photoAssetId);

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
        <span className="slot-placeholder">{t('slotPlaceholder')}</span>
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
  hasPhoto: boolean,
): React.CSSProperties {
  // Dashed placeholder border only for empty slots — a filled slot with a
  // 0-width stroke ("none" preset) must render borderless.
  const borderCss = border.width > 0
    ? `${border.width}px ${border.style} ${border.color}`
    : hasPhoto ? 'none' : '2px dashed #ccc';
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
// Port 02: per-handle drag modes — each corner/edge anchors the opposite side
// (remote fix f1833bc; previously all corners behaved as SE and top/left edges
// grew the wrong way).
type FreeDragMode = 'none' | 'move' | 'scale-nw' | 'scale-ne' | 'scale-sw' | 'scale-se' | 'scale-top' | 'scale-bottom' | 'scale-left' | 'scale-right' | 'rotate';

function FreePlacementView({
  item,
  viewportRef,
  style,
  photoAssets,
  onSelect,
  canvasScale,
  selected,
}: {
  item: FreePlacementItem;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  style: StyleTheme;
  photoAssets: PhotoAsset[];
  onSelect: (id: string) => void;
  canvasScale: number;
  /** port 03: selected in App state (canvas click or layer panel) — shows outline */
  selected: boolean;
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
          // lockAspectRatio forces original-image aspect on the rectangle regardless of fillMode.
          // Otherwise: stretch fillMode = free aspect; cover/contain already imply locked aspect visually.
          const newW = Math.max(5, start.width + pctX);
          if (item.lockAspectRatio || item.fillMode !== 'stretch') {
            // height is % of canvas height; convert width % → height % preserving image aspect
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
        cursor: mode === 'move' ? 'grabbing' : 'grab',
        userSelect: 'none',
        // port 03: persistent outline while selected (panel↔canvas sync)
        outline: mode !== 'none' || selected ? '2px solid var(--accent)' : undefined,
        outlineOffset: '2px',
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
  selected,
}: {
  overlay: TextOverlay;
  viewportRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  canvasScale: number;
  /** port 03: selected in App state (canvas click or layer panel) — shows outline */
  selected: boolean;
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
        cursor: mode === 'none' ? 'grab' : 'grabbing',
        userSelect: 'none',
        // port 03: persistent outline while selected (panel↔canvas sync)
        outline: mode !== 'none' || selected ? '2px solid var(--accent)' : undefined,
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
