import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { exportProject, downloadBlob } from '@/engine/exporter';
import { resolveExportSize } from '@/types';
import type { ExportResolution } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

const RESOLUTIONS: { value: ExportResolution; label: string }[] = [
  { value: '1080', label: '1080p 短边' },
  { value: '2048', label: '2K 短边' },
  { value: '4096', label: '4K 短边' },
];

const FORMATS = [
  { value: 'png', label: 'PNG 无损' },
  { value: 'jpeg', label: 'JPEG 压缩' },
  { value: 'webp', label: 'WebP 高效' },
] as const;

export function ExportDialog({ open, onClose, canvasRef }: Props) {
  const project = useProjectStore((s) => s.project);
  const updateExportConfig = useProjectStore((s) => s.updateExportConfig);
  const styles = useProjectStore((s) => s.styles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !project) return null;

  const cfg = project.exportConfig;
  const [w, h] = resolveExportSize(cfg);

  const handleExport = async () => {
    if (!project) return;
    const style = styles.find((s) => s.id === project.styleId);
    const domNode = canvasRef.current;
    if (!domNode) {
      setError('画布未就绪');
      return;
    }
    if (!style) {
      setError('模板数据缺失');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // If customBackground is an uploaded image (dataURL), it's already applied
      // to the DOM via backgroundImage — pass null so modern-screenshot doesn't
      // paint a solid color over it. Otherwise pass the color/gradient string.
      const customBg = project.customBackground;
      const isCustomImage = customBg?.startsWith('data:') ?? false;
      const bgValue = isCustomImage
        ? null
        : customBg ?? style.background.value;
      const blob = await exportProject(domNode, cfg, bgValue);
      downloadBlob(blob, `photo-cc-${project.id.slice(0, 8)}.${cfg.format}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>导出图片</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="panel-field">
            <label>当前比例</label>
            <div className="export-current-ratio">{cfg.aspectRatio}{cfg.aspectRatio === 'custom' && cfg.customRatio ? ` (${cfg.customRatio[0]}:${cfg.customRatio[1]})` : ''}</div>
            <button className="btn btn-sm btn-secondary" onClick={onClose}>修改比例请用“画布尺寸”面板</button>
          </div>

          <div className="panel-field">
            <label>分辨率</label>
            <select value={cfg.resolution}
              onChange={(e) => updateExportConfig({ resolution: e.target.value as ExportResolution })}>
              {RESOLUTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div className="panel-field">
            <label>文件格式</label>
            <select value={cfg.format}
              onChange={(e) => updateExportConfig({ format: e.target.value as typeof cfg.format })}>
              {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>

          {cfg.format !== 'png' && (
            <div className="panel-field">
              <div className="panel-slider-header">
                <label>质量</label>
                <span className="panel-slider-value">{Math.round(cfg.quality * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.01}
                max={1}
                step={0.01}
                value={cfg.quality}
                onChange={(e) => updateExportConfig({ quality: Number(e.target.value) })}
              />
            </div>
          )}

          <div className="export-size-preview">输出尺寸：{w} × {h} px</div>

          {error && <div className="export-error">{error}</div>}

          <div className="export-actions">
            <button className="btn" onClick={onClose} disabled={busy}>取消</button>
            <button className="btn btn-primary" onClick={handleExport} disabled={busy}>
              {busy ? '导出中…' : '导出图片'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
