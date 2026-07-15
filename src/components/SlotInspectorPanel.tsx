import { useProjectStore } from '@/store/project';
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

  return (
    <div className="text-editor-panel slot-inspector-panel">
      <div className="text-editor-panel-header">
        <h3>{mode === 'slot' ? '槽位调整' : '照片调整'}</h3>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>
      <div className="text-editor-panel-body">
        {mode === 'free' && freeItem && (
          <section className="panel-section">
            <div className="panel-section-title">位置与尺寸</div>
            <div className="panel-row-2">
              <NumberField label="X%" value={Math.round(freeItem.x * 10) / 10}
                onChange={(v) => updateFreeItem(id, { x: v })} />
              <NumberField label="Y%" value={Math.round(freeItem.y * 10) / 10}
                onChange={(v) => updateFreeItem(id, { y: v })} />
            </div>
            <div className="panel-row-2">
              <NumberField label="宽%" value={Math.round(freeItem.width * 10) / 10}
                onChange={(v) => updateFreeItem(id, { width: Math.max(5, v) })} />
              <NumberField label="高%" value={Math.round(freeItem.height * 10) / 10}
                onChange={(v) => updateFreeItem(id, { height: Math.max(5, v) })} />
            </div>
            <Slider label="旋转°" min={-180} max={180} step={1} value={freeItem.rotation}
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
              重置到原始比例
            </button>
          </section>
        )}

        {mode === 'free' && freeItem && (
          <section className="panel-section">
            <div className="panel-section-title">填充模式</div>
            <div className="panel-field">
              <select value={freeItem.fillMode}
                onChange={(e) => updateFreeItem(id, { fillMode: e.target.value as FillMode })}>
                {FILL_MODES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <label className="panel-checkbox">
              <input type="checkbox" checked={freeItem.lockAspectRatio}
                onChange={(e) => updateFreeItem(id, { lockAspectRatio: e.target.checked })} />
              <span>拉伸模式下拖角锁定原始比例</span>
            </label>
          </section>
        )}

        <section className="panel-section">
          <div className="panel-section-title">变换</div>
          <Slider label="水平偏移" min={-100} max={100} step={1} value={adj.panX}
            onChange={(v) => setAdjustment({ panX: v })} />
          <Slider label="垂直偏移" min={-100} max={100} step={1} value={adj.panY}
            onChange={(v) => setAdjustment({ panY: v })} />
          <Slider label="缩放" min={0.1} max={5} step={0.05} value={adj.zoom}
            onChange={(v) => setAdjustment({ zoom: v })} />
          {mode === 'slot' && (
            <Slider label="旋转°" min={-180} max={180} step={1} value={adj.rotation}
              onChange={(v) => setAdjustment({ rotation: v })} />
          )}
          <button className="btn btn-sm btn-secondary"
            onClick={() => setAdjustment({ ...DEFAULT_ADJUSTMENT })}>重置调整</button>
        </section>

        <section className="panel-section">
          <div className="panel-section-title">色彩</div>
          <Slider label="亮度" min={-100} max={100} step={1} value={adj.brightness}
            onChange={(v) => setAdjustment({ brightness: v })} />
          <Slider label="对比度" min={-100} max={100} step={1} value={adj.contrast}
            onChange={(v) => setAdjustment({ contrast: v })} />
          <Slider label="饱和度" min={-100} max={100} step={1} value={adj.saturation}
            onChange={(v) => setAdjustment({ saturation: v })} />
        </section>

        <section className="panel-section">
          <div className="panel-section-title">圆角覆写</div>
          <label className="panel-checkbox">
            <input type="checkbox" checked={cornerRadius !== null}
              onChange={(e) => setCornerRadius(e.target.checked ? 0 : null)} />
            <span>启用</span>
          </label>
          {cornerRadius !== null && (
            <Slider label="圆角 px" min={0} max={100} step={1} value={cornerRadius}
              onChange={(v) => setCornerRadius(v)} />
          )}
        </section>

        <section className="panel-section">
          <div className="panel-section-title">
            <span>边框覆写</span>
            <input type="checkbox" checked={border !== null}
              onChange={(e) => setBorder(e.target.checked
                ? { width: 2, color: '#007aff', style: 'solid' }
                : null)} />
          </div>
          {border && (
            <>
              <Slider label="粗细" min={0} max={20} step={1} value={border.width}
                onChange={(v) => setBorder({ ...border, width: v })} />
              <div className="panel-row-2">
                <div className="panel-field">
                  <label>颜色</label>
                  <input type="color" value={border.color}
                    onChange={(e) => setBorder({ ...border, color: e.target.value })} />
                </div>
                <div className="panel-field">
                  <label>样式</label>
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
            <span>阴影覆写</span>
            <input type="checkbox" checked={shadow !== null}
              onChange={(e) => setShadow(e.target.checked
                ? { offsetX: 0, offsetY: 4, blur: 12, spread: 0, color: 'rgba(0,0,0,0.3)' }
                : null)} />
          </div>
          {shadow && (
            <>
              <div className="panel-row-2">
                <NumberField label="X偏移" value={shadow.offsetX}
                  onChange={(v) => setShadow({ ...shadow, offsetX: v })} />
                <NumberField label="Y偏移" value={shadow.offsetY}
                  onChange={(v) => setShadow({ ...shadow, offsetY: v })} />
              </div>
              <div className="panel-row-2">
                <NumberField label="模糊" value={shadow.blur}
                  onChange={(v) => setShadow({ ...shadow, blur: Math.max(0, v) })} />
                <NumberField label="扩散" value={shadow.spread}
                  onChange={(v) => setShadow({ ...shadow, spread: v })} />
              </div>
              <div className="panel-field">
                <label>颜色</label>
                <input type="color" value={normalizeColor(shadow.color)}
                  onChange={(e) => setShadow({ ...shadow, color: e.target.value })} />
              </div>
            </>
          )}
        </section>

        {mode === 'free' && (
          <section className="panel-section">
            <div className="panel-section-title">图层</div>
            <div className="panel-row-2">
              <button className="btn btn-sm" onClick={() => sendBackward(id)}>下移</button>
              <button className="btn btn-sm" onClick={() => bringForward(id)}>上移</button>
            </div>
          </section>
        )}

        <button className="btn btn-danger" onClick={handleRemove}>
          {mode === 'slot' ? '移除照片' : '删除照片'}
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
        onPointerDown={() => beginTransaction()}
        onPointerUp={() => endTransaction()}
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
