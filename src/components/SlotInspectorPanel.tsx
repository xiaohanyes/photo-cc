import { useRef } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';
import type { BorderConfig, ShadowConfig, FillMode, FreePlacementItem } from '@/types';
import { DEFAULT_ADJUSTMENT, editingCanvasSize } from '@/types';

interface Props {
  /** slotId when in grid/freeform mode, freeItemId when in free mode */
  id: string;
  mode: 'slot' | 'free';
  onClose: () => void;
}

const BORDER_STYLES: BorderConfig['style'][] = ['solid', 'dashed', 'dotted', 'double'];
const FILL_MODES: FillMode[] = ['cover', 'contain', 'stretch'];

export function SlotInspectorPanel({ id, mode, onClose }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const updateAdjustment = useProjectStore((s) => s.updateAdjustment);
  const updateSlotBorderOverride = useProjectStore((s) => s.updateSlotBorderOverride);
  const updateSlotShadowOverride = useProjectStore((s) => s.updateSlotShadowOverride);
  const updateSlotCornerRadiusOverride = useProjectStore((s) => s.updateSlotCornerRadiusOverride);
  const removePhotoFromSlot = useProjectStore((s) => s.removePhotoFromSlot);

  const updateFreeItem = useProjectStore((s) => s.updateFreeItem);
  const removeFreeItem = useProjectStore((s) => s.removeFreeItem);
  const bringForward = useProjectStore((s) => s.bringForward);
  const sendBackward = useProjectStore((s) => s.sendBackward);
  const replaceFreeItemWithAsset = useProjectStore((s) => s.replaceFreeItemWithAsset); // ticket 02
  const replaceInputRef = useRef<HTMLInputElement>(null);

  if (!project) return null;

  // Resolve current selection
  const slot = mode === 'slot' ? project.slots.find((s) => s.slotId === id) ?? null : null;
  const freeItem = mode === 'free' ? project.freePlacementItems.find((i) => i.id === id) ?? null : null;
  const styles = useProjectStore.getState().styles;
  const styleTheme = styles.find((s) => s.id === project.styleId);

  if (!styleTheme) return null;
  if (mode === 'slot' && !slot) return null;
  if (mode === 'free' && !freeItem) return null;

  const adj = mode === 'slot' ? slot!.adjustment : freeItem!.adjustment;
  const border = mode === 'slot' ? slot!.borderOverride ?? null : freeItem!.borderOverride ?? null;
  const shadow = mode === 'slot' ? slot!.shadowOverride ?? null : freeItem!.shadowOverride ?? null;
  const cornerRadius = mode === 'slot'
    ? slot!.cornerRadiusOverride ?? null
    : freeItem!.cornerRadiusOverride ?? null;

  const setAdjustment = (patch: Partial<typeof adj>) => {
    if (mode === 'slot') updateAdjustment(id, patch);
    else updateFreeItem(id, { adjustment: { ...adj, ...patch } });
  };
  const setBorder = (b: BorderConfig | null) => {
    if (mode === 'slot') updateSlotBorderOverride(id, b);
    else updateFreeItem(id, { borderOverride: b });
  };
  const setShadow = (sh: ShadowConfig | null) => {
    if (mode === 'slot') updateSlotShadowOverride(id, sh);
    else updateFreeItem(id, { shadowOverride: sh });
  };
  const setCornerRadius = (r: number | null) => {
    if (mode === 'slot') updateSlotCornerRadiusOverride(id, r);
    else updateFreeItem(id, { cornerRadiusOverride: r });
  };

  const handleRemove = () => {
    if (mode === 'slot') removePhotoFromSlot(id);
    else removeFreeItem(id);
    onClose();
  };

  // Ticket 02: replace this image with a new file; per-image effect overrides
  // (border/shadow/corner) survive — see replaceFreeItemWithAsset in the store.
  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        replaceFreeItemWithAsset(id, {
          id: crypto.randomUUID(),
          dataUrl: reader.result as string,
          width: img.width,
          height: img.height,
          fileName: file.name,
          fileSize: file.size,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="text-editor-panel slot-inspector-panel">
      <div className="text-editor-panel-header">
        <h3>{mode === 'slot' ? t('slotAdjust') : t('photoAdjust')}</h3>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>
      <div className="text-editor-panel-body">
        {mode === 'free' && freeItem && (
          <section className="panel-section">
            <div className="panel-section-title">{t('positionSize')}</div>
            <div className="panel-row-2">
              <NumberField label="X%" value={Math.round(freeItem.x * 10) / 10}
                onChange={(v) => updateFreeItem(id, { x: v })} />
              <NumberField label="Y%" value={Math.round(freeItem.y * 10) / 10}
                onChange={(v) => updateFreeItem(id, { y: v })} />
            </div>
            <div className="panel-row-2">
              <NumberField label={t('widthPct')} value={Math.round(freeItem.width * 10) / 10}
                onChange={(v) => updateFreeItem(id, { width: Math.max(5, v) })} />
              <NumberField label={t('heightPct')} value={Math.round(freeItem.height * 10) / 10}
                onChange={(v) => updateFreeItem(id, { height: Math.max(5, v) })} />
            </div>
            <Slider label={t('rotationDeg')} min={-180} max={180} step={1} value={freeItem.rotation}
              onChange={(v) => updateFreeItem(id, { rotation: v })} />
            <button className="btn btn-sm btn-secondary"
              onClick={() => {
                const asset = project.photoAssets.find((a) => a.id === freeItem.photoAssetId);
                const aspect = asset && asset.height ? asset.width / asset.height : 1;
                // height % must account for canvas w/h ratio to preserve image aspect visually
                const [ew, eh] = editingCanvasSize(project.exportConfig);
                const canvasAspect = ew / eh;
                updateFreeItem(id, { height: (freeItem.width * canvasAspect) / aspect });
              }}>
              {t('resetToAspect')}
            </button>
          </section>
        )}

        {mode === 'free' && freeItem && (
          <section className="panel-section">
            <div className="panel-section-title">{t('fillMode')}</div>
            <div className="panel-field">
              <select value={freeItem.fillMode}
                onChange={(e) => updateFreeItem(id, { fillMode: e.target.value as FillMode })}>
                {FILL_MODES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <label className="panel-checkbox">
              <input type="checkbox" checked={freeItem.lockAspectRatio}
                onChange={(e) => updateFreeItem(id, { lockAspectRatio: e.target.checked })} />
              <span>{t('lockAspectTip')}</span>
            </label>
          </section>
        )}

        <section className="panel-section">
          <div className="panel-section-title">{t('transform')}</div>
          <Slider label={t('panX')} min={-100} max={100} step={1} value={adj.panX}
            onChange={(v) => setAdjustment({ panX: v })} />
          <Slider label={t('panY')} min={-100} max={100} step={1} value={adj.panY}
            onChange={(v) => setAdjustment({ panY: v })} />
          <Slider label={t('zoom')} min={0.1} max={5} step={0.05} value={adj.zoom}
            onChange={(v) => setAdjustment({ zoom: v })} />
          {mode === 'slot' && (
            <Slider label={t('rotationDeg')} min={-180} max={180} step={1} value={adj.rotation}
              onChange={(v) => setAdjustment({ rotation: v })} />
          )}
          <button className="btn btn-sm btn-secondary"
            onClick={() => setAdjustment({ ...DEFAULT_ADJUSTMENT })}>{t('resetAdjust')}</button>
        </section>

        <section className="panel-section">
          <div className="panel-section-title">{t('colorSection')}</div>
          <Slider label={t('brightness')} min={-100} max={100} step={1} value={adj.brightness}
            onChange={(v) => setAdjustment({ brightness: v })} />
          <Slider label={t('contrast')} min={-100} max={100} step={1} value={adj.contrast}
            onChange={(v) => setAdjustment({ contrast: v })} />
          <Slider label={t('saturation')} min={-100} max={100} step={1} value={adj.saturation}
            onChange={(v) => setAdjustment({ saturation: v })} />
        </section>

        <section className="panel-section">
          <div className="panel-section-title">{t('cornerOverride')}</div>
          <label className="panel-checkbox">
            <input type="checkbox" checked={cornerRadius !== null}
              onChange={(e) => setCornerRadius(e.target.checked ? 0 : null)} />
            <span>{t('enable')}</span>
          </label>
          {cornerRadius !== null && (
            <Slider label={t('cornerPx')} min={0} max={100} step={1} value={cornerRadius}
              onChange={(v) => setCornerRadius(v)} />
          )}
        </section>

        <section className="panel-section">
          <div className="panel-section-title">
            <span>{t('borderOverride')}</span>
            <input type="checkbox" checked={border !== null}
              onChange={(e) => setBorder(e.target.checked
                ? { width: 2, color: '#007aff', style: 'solid' }
                : null)} />
          </div>
          {border && (
            <>
              <Slider label={t('borderWidth')} min={0} max={20} step={1} value={border.width}
                onChange={(v) => setBorder({ ...border, width: v })} />
              <div className="panel-row-2">
                <div className="panel-field">
                  <label>{t('color')}</label>
                  <input type="color" value={border.color}
                    onChange={(e) => setBorder({ ...border, color: e.target.value })} />
                </div>
                <div className="panel-field">
                  <label>{t('borderStyle')}</label>
                  <select value={border.style}
                    onChange={(e) => setBorder({ ...border, style: e.target.value as BorderConfig['style'] })}>
                    {BORDER_STYLES.map((bs) => <option key={bs} value={bs}>{bs}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="panel-section">
          <div className="panel-section-title">
            <span>{t('shadowOverride')}</span>
            <input type="checkbox" checked={shadow !== null}
              onChange={(e) => setShadow(e.target.checked
                ? { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.3)' }
                : null)} />
          </div>
          {shadow && (
            <>
              <div className="panel-row-2">
                <NumberField label={t('offsetX')} value={shadow.offsetX}
                  onChange={(v) => setShadow({ ...shadow, offsetX: v })} />
                <NumberField label={t('offsetY')} value={shadow.offsetY}
                  onChange={(v) => setShadow({ ...shadow, offsetY: v })} />
              </div>
              <div className="panel-row-2">
                <NumberField label={t('blur')} value={shadow.blur}
                  onChange={(v) => setShadow({ ...shadow, blur: Math.max(0, v) })} />
                <NumberField label={t('spread')} value={shadow.spread}
                  onChange={(v) => setShadow({ ...shadow, spread: v })} />
              </div>
              <div className="panel-field">
                <label>{t('color')}</label>
                <input type="color" value={normalizeColor(shadow.color)}
                  onChange={(e) => setShadow({ ...shadow, color: e.target.value })} />
              </div>
            </>
          )}
        </section>

        {mode === 'free' && (
          <section className="panel-section">
            <div className="panel-section-title">{t('layerSection')}</div>
            <div className="panel-row-2">
              <button className="btn btn-sm" onClick={() => sendBackward(id)}>{t('moveDown')}</button>
              <button className="btn btn-sm" onClick={() => bringForward(id)}>{t('moveUp')}</button>
            </div>
          </section>
        )}

        {mode === 'free' && (
          <button className="btn btn-secondary" onClick={() => replaceInputRef.current?.click()}>
            {t('replacePhoto')}
          </button>
        )}
        <input ref={replaceInputRef} type="file" accept="image/*" hidden onChange={handleReplaceFile} />
        <button className="btn btn-danger" onClick={handleRemove}>
          {mode === 'slot' ? t('removePhoto') : t('deletePhoto')}
        </button>
      </div>
    </div>
  );
}

function Slider({
  label, min, max, step, value, onChange,
}: {
  label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <div className="panel-field">
      <div className="panel-slider-header">
        <label>{label}</label>
        <span className="panel-slider-value">{formatValue(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function NumberField({
  label, value, onChange,
}: {
  label: string; value: number; onChange: (v: number) => void;
}) {
  return (
    <div className="panel-field">
      <label>{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function formatValue(v: number): string {
  return Number.isInteger(v) ? v.toString() : v.toFixed(2);
}

function normalizeColor(c: string): string {
  if (c.startsWith('#')) return c;
  return '#000000';
}
