import { useRef, useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT, type MsgKey } from '@/i18n';
import type { BorderConfig, ShadowConfig, FillMode, FreePlacementItem } from '@/types';
import { DEFAULT_ADJUSTMENT, editingCanvasSize, projectAutoRatio } from '@/types';

interface Props {
  /** slotId when in grid/freeform mode, freeItemId when in free mode */
  id: string;
  mode: 'slot' | 'free';
  onClose: () => void;
}

const BORDER_STYLES: BorderConfig['style'][] = ['solid', 'dashed', 'dotted', 'double'];
const FILL_MODES: FillMode[] = ['cover', 'contain', 'stretch'];

// ── Ticket 05: effect tiers ──
// Tiers are pure presets over the existing ShadowConfig/BorderConfig structures.

const CORNER_STEPS = [0, 8, 16, 24];

interface ShadowTier {
  id: 'none' | 'grounded' | 'soft' | 'float' | 'drama';
  label: MsgKey;
  config: ShadowConfig;
}

/** Hand-tuned tier values — each step reads as a distinct elevation. */
const SHADOW_TIERS: ShadowTier[] = [
  { id: 'none', label: 'tierNone', config: { offsetX: 0, offsetY: 0, blur: 0, spread: 0, color: 'rgba(0,0,0,0)' } },
  // Tight, dark contact shadow — the photo sits on the surface.
  { id: 'grounded', label: 'shadowGrounded', config: { offsetX: 0, offsetY: 2, blur: 4, spread: 0, color: 'rgba(0,0,0,0.5)' } },
  // Gentle diffuse halo — the classic card look.
  { id: 'soft', label: 'shadowSoft', config: { offsetX: 0, offsetY: 8, blur: 24, spread: 0, color: 'rgba(0,0,0,0.22)' } },
  // Larger drop with negative spread — clearly lifted off the canvas.
  { id: 'float', label: 'shadowFloat', config: { offsetX: 0, offsetY: 18, blur: 40, spread: -6, color: 'rgba(0,0,0,0.35)' } },
  // Long, deep and dark — poster-grade drama.
  { id: 'drama', label: 'shadowDrama', config: { offsetX: 0, offsetY: 32, blur: 64, spread: -10, color: 'rgba(0,0,0,0.55)' } },
];

interface BorderPreset {
  id: 'none' | 'thinWhite' | 'thinBlack';
  label: MsgKey;
  config: BorderConfig;
}

const BORDER_PRESETS: BorderPreset[] = [
  { id: 'none', label: 'tierNone', config: { width: 0, color: '#ffffff', style: 'solid' } },
  { id: 'thinWhite', label: 'strokeThinWhite', config: { width: 3, color: '#ffffff', style: 'solid' } },
  { id: 'thinBlack', label: 'strokeThinBlack', config: { width: 3, color: '#000000', style: 'solid' } },
];

function isNoShadow(s: ShadowConfig): boolean {
  return s.blur <= 0 && s.spread <= 0 && s.offsetX === 0 && s.offsetY === 0;
}

function shadowTierId(eff: ShadowConfig): ShadowTier['id'] | 'custom' {
  if (isNoShadow(eff)) return 'none';
  const hit = SHADOW_TIERS.find((tier) => tier.id !== 'none'
    && eff.offsetX === tier.config.offsetX && eff.offsetY === tier.config.offsetY
    && eff.blur === tier.config.blur && eff.spread === tier.config.spread
    && eff.color === tier.config.color);
  return hit ? hit.id : 'custom';
}

function borderPresetId(eff: BorderConfig): BorderPreset['id'] | 'custom' {
  if (eff.width === 0) return 'none';
  const hit = BORDER_PRESETS.find((p) => p.id !== 'none'
    && eff.width === p.config.width && eff.style === p.config.style
    && eff.color.toLowerCase() === p.config.color);
  return hit ? hit.id : 'custom';
}

function isTransparent(c: string): boolean {
  return c === 'transparent' || /rgba\([^)]*,\s*0\s*\)/.test(c);
}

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

  const [advancedOpen, setAdvancedOpen] = useState(false);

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

  // Effective values: override if set, otherwise the style theme defaults.
  // Tier chips match against these so theme-provided looks light up too.
  const effShadow = shadow ?? styleTheme.slotShadow;
  const effBorder = border ?? styleTheme.slotBorder;
  const effCorner = cornerRadius ?? styleTheme.cornerRadius;
  const activeShadowTier = shadowTierId(effShadow);
  const activeBorderPreset = borderPresetId(effBorder);

  /** Fine-tune from the Advanced section; keeps tier structure untouched. */
  const editShadow = (patch: Partial<ShadowConfig>) => {
    const base = { ...effShadow };
    // Editing geometry of an invisible shadow would show nothing — give it ink.
    if (patch.color === undefined && isTransparent(base.color)) base.color = 'rgba(0,0,0,0.35)';
    setShadow({ ...base, ...patch });
  };
  const editBorder = (patch: Partial<BorderConfig>) => {
    setBorder({ ...effBorder, ...patch });
  };
  const pickCustomBorder = () => {
    // Entering custom from "none" needs a visible starting point.
    if (effBorder.width === 0) setBorder({ width: 3, color: '#007aff', style: 'solid' });
    else if (!border) setBorder({ ...effBorder });
    setAdvancedOpen(true);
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
                const [ew, eh] = editingCanvasSize(project.exportConfig, projectAutoRatio(project));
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
          <div className="panel-section-title">
            <span>{t('cornerSection')}</span>
            {cornerRadius !== null && (
              <button className="panel-reset-link" onClick={() => setCornerRadius(null)}>
                {t('followTheme')}
              </button>
            )}
          </div>
          <div className="tier-chips tier-chips-4">
            {CORNER_STEPS.map((r) => (
              <button key={r}
                className={`tier-chip ${effCorner === r ? 'active' : ''}`}
                onClick={() => setCornerRadius(r)}>
                {r}
              </button>
            ))}
          </div>
          <Slider label={t('cornerPx')} min={0} max={100} step={1} value={effCorner}
            onChange={(v) => setCornerRadius(v)} />
        </section>

        <section className="panel-section">
          <div className="panel-section-title">
            <span>{t('shadowSection')}</span>
            {shadow !== null && (
              <button className="panel-reset-link" onClick={() => setShadow(null)}>
                {t('followTheme')}
              </button>
            )}
          </div>
          <div className="tier-chips tier-chips-3">
            {SHADOW_TIERS.map((tier) => (
              <button key={tier.id}
                className={`tier-chip ${activeShadowTier === tier.id ? 'active' : ''}`}
                onClick={() => setShadow({ ...tier.config })}>
                {t(tier.label)}
              </button>
            ))}
            {activeShadowTier === 'custom' && (
              <button className="tier-chip active" onClick={() => setAdvancedOpen(true)}>
                {t('tierCustom')}
              </button>
            )}
          </div>
        </section>

        <section className="panel-section">
          <div className="panel-section-title">
            <span>{t('strokeSection')}</span>
            {border !== null && (
              <button className="panel-reset-link" onClick={() => setBorder(null)}>
                {t('followTheme')}
              </button>
            )}
          </div>
          <div className="tier-chips tier-chips-4">
            {BORDER_PRESETS.map((p) => (
              <button key={p.id}
                className={`tier-chip ${activeBorderPreset === p.id ? 'active' : ''}`}
                onClick={() => setBorder({ ...p.config })}>
                {t(p.label)}
              </button>
            ))}
            <button className={`tier-chip ${activeBorderPreset === 'custom' ? 'active' : ''}`}
              onClick={pickCustomBorder}>
              {t('tierCustom')}
            </button>
          </div>
        </section>

        <section className="panel-section">
          <button className="panel-advanced-toggle" onClick={() => setAdvancedOpen(!advancedOpen)}>
            <span>{t('advanced')}</span>
            <span>{advancedOpen ? '▾' : '▸'}</span>
          </button>
          {advancedOpen && (
            <>
              <div className="panel-subsection-title">{t('shadowSection')}</div>
              <div className="panel-row-2">
                <NumberField label={t('offsetX')} value={effShadow.offsetX}
                  onChange={(v) => editShadow({ offsetX: v })} />
                <NumberField label={t('offsetY')} value={effShadow.offsetY}
                  onChange={(v) => editShadow({ offsetY: v })} />
              </div>
              <div className="panel-row-2">
                <NumberField label={t('blur')} value={effShadow.blur}
                  onChange={(v) => editShadow({ blur: Math.max(0, v) })} />
                <NumberField label={t('spread')} value={effShadow.spread}
                  onChange={(v) => editShadow({ spread: v })} />
              </div>
              <div className="panel-field">
                <label>{t('color')}</label>
                <input type="color" value={normalizeColor(effShadow.color)}
                  onChange={(e) => editShadow({ color: e.target.value })} />
              </div>
              <div className="panel-subsection-title">{t('strokeSection')}</div>
              <Slider label={t('borderWidth')} min={0} max={20} step={1} value={effBorder.width}
                onChange={(v) => editBorder({ width: v })} />
              <div className="panel-row-2">
                <div className="panel-field">
                  <label>{t('color')}</label>
                  <input type="color" value={normalizeColor(effBorder.color)}
                    onChange={(e) => editBorder({ color: e.target.value })} />
                </div>
                <div className="panel-field">
                  <label>{t('borderStyle')}</label>
                  <select value={effBorder.style}
                    onChange={(e) => editBorder({ style: e.target.value as BorderConfig['style'] })}>
                    {BORDER_STYLES.map((bs) => <option key={bs} value={bs}>{bs}</option>)}
                  </select>
                </div>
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
  // port 04: one undo snapshot per drag; the store's debounced IndexedDB save
  // then lands once after release — save timing is "on mouse up", as remote.
  const beginTransaction = useProjectStore((s) => s.beginTransaction);
  const endTransaction = useProjectStore((s) => s.endTransaction);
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
        onPointerDown={beginTransaction}
        onPointerUp={endTransaction}
        onPointerCancel={endTransaction}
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
