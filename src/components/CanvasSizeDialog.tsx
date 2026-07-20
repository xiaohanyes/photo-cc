import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';
import { editingCanvasSize, resolveExportSize } from '@/types';
import type { ExportAspectRatio } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CanvasSizeDialog({ open, onClose }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const updateExportConfig = useProjectStore((s) => s.updateExportConfig);

  const [wInput, setWInput] = useState('16');
  const [hInput, setHInput] = useState('9');

  if (!open || !project) return null;

  const ratios: { value: ExportAspectRatio; label: string }[] = [
    { value: '1:1', label: '1:1' },
    { value: '16:9', label: '16:9' },
    { value: '4:3', label: '4:3' },
    { value: '3:2', label: '3:2' },
    { value: 'A4', label: t('a4p') },
    { value: 'A5', label: t('a5p') },
    { value: 'A4H', label: t('a4l') },
    { value: 'A5H', label: t('a5l') },
    { value: 'custom', label: t('custom') },
  ];

  const cfg = project.exportConfig;
  const [editW, editH] = editingCanvasSize(cfg);
  const [exportW, exportH] = resolveExportSize(cfg);

  const syncCustomRatio = () => {
    const w = Math.max(1, parseInt(wInput, 10) || 1);
    const h = Math.max(1, parseInt(hInput, 10) || 1);
    updateExportConfig({ aspectRatio: 'custom', customRatio: [w, h] });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t('canvasSize')}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="panel-field">
            <label>{t('ratioPresets')}</label>
            <div className="ratio-presets">
              {ratios.map((r) => (
                <button
                  key={r.value}
                  className={`ratio-preset ${cfg.aspectRatio === r.value ? 'active' : ''}`}
                  onClick={() => updateExportConfig({ aspectRatio: r.value })}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {cfg.aspectRatio === 'custom' && (
            <div className="panel-field">
              <label>{t('customRatio')}</label>
              <div className="ratio-custom-row">
                <input type="number" min={1} value={wInput}
                  onChange={(e) => setWInput(e.target.value)}
                  onBlur={syncCustomRatio} />
                <span>:</span>
                <input type="number" min={1} value={hInput}
                  onChange={(e) => setHInput(e.target.value)}
                  onBlur={syncCustomRatio} />
                <button className="btn btn-sm btn-primary" onClick={syncCustomRatio}>{t('apply')}</button>
              </div>
            </div>
          )}

          <div className="canvas-size-info">
            <div>{t('editCanvas')}<strong>{editW} × {editH}</strong> px</div>
            <div>{t('exportSizeLabel')}<strong>{exportW} × {exportH}</strong> px</div>
            <div className="canvas-size-hint">{t('canvasSizeHint')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
