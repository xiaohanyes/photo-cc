import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';
import { exportProject, downloadBlob } from '@/engine/exporter';
import { resolveExportSize, projectAutoRatio } from '@/types';
import type { ExportResolution } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function ExportDialog({ open, onClose, canvasRef }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const updateExportConfig = useProjectStore((s) => s.updateExportConfig);
  const beginTransaction = useProjectStore((s) => s.beginTransaction); // port 04
  const endTransaction = useProjectStore((s) => s.endTransaction); // port 04
  const styles = useProjectStore((s) => s.styles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !project) return null;

  const resolutions: { value: ExportResolution; label: string }[] = [
    { value: '1080', label: t('res1080') },
    { value: '2048', label: t('res2k') },
    { value: '4096', label: t('res4k') },
  ];
  const formats = [
    { value: 'png', label: t('fmtPng') },
    { value: 'jpeg', label: t('fmtJpeg') },
    { value: 'webp', label: t('fmtWebp') },
  ] as const;

  const cfg = project.exportConfig;
  // 'auto' (ticket 04): export size follows the same resolved ratio as the editing canvas
  const [w, h] = resolveExportSize(cfg, projectAutoRatio(project));

  const handleExport = async () => {
    if (!project) return;
    const style = styles.find((s) => s.id === project.styleId);
    const domNode = canvasRef.current;
    if (!domNode) {
      setError(t('canvasNotReady'));
      return;
    }
    if (!style) {
      setError(t('templateMissing'));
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
      setError(err instanceof Error ? err.message : t('exportFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t('exportImage')}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="panel-field">
            <label>{t('currentRatio')}</label>
            <div className="export-current-ratio">{cfg.aspectRatio === 'auto' ? t('ratioAuto') : cfg.aspectRatio}{cfg.aspectRatio === 'custom' && cfg.customRatio ? ` (${cfg.customRatio[0]}:${cfg.customRatio[1]})` : ''}</div>
            <button className="btn btn-sm btn-secondary" onClick={onClose}>{t('changeRatioHint')}</button>
          </div>

          <div className="panel-field">
            <label>{t('resolution')}</label>
            <select value={cfg.resolution}
              onChange={(e) => updateExportConfig({ resolution: e.target.value as ExportResolution })}>
              {resolutions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div className="panel-field">
            <label>{t('fileFormat')}</label>
            <select value={cfg.format}
              onChange={(e) => updateExportConfig({ format: e.target.value as typeof cfg.format })}>
              {formats.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>

          {cfg.format !== 'png' && (
            <div className="panel-field">
              <div className="panel-slider-header">
                <label>{t('quality')}</label>
                <span className="panel-slider-value">{Math.round(cfg.quality * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.01}
                max={1}
                step={0.01}
                value={cfg.quality}
                onChange={(e) => updateExportConfig({ quality: Number(e.target.value) })}
                onPointerDown={beginTransaction}
                onPointerUp={endTransaction}
                onPointerCancel={endTransaction}
              />
            </div>
          )}

          <div className="export-size-preview">{t('outputSize')}{w} × {h} px</div>

          {error && <div className="export-error">{error}</div>}

          <div className="export-actions">
            <button className="btn" onClick={onClose} disabled={busy}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={handleExport} disabled={busy}>
              {busy ? t('exporting') : t('exportImage')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
