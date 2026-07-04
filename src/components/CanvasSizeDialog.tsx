import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { editingCanvasSize, resolveExportSize } from '@/types';
import type { ExportAspectRatio } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
}

const RATIOS: { value: ExportAspectRatio; label: string }[] = [
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '4:3', label: '4:3' },
  { value: '3:2', label: '3:2' },
  { value: 'A4', label: 'A4 竖版' },
  { value: 'A5', label: 'A5 竖版' },
  { value: 'A4H', label: 'A4 横版' },
  { value: 'A5H', label: 'A5 横版' },
  { value: 'custom', label: '自定义' },
];

export function CanvasSizeDialog({ open, onClose }: Props) {
  const project = useProjectStore((s) => s.project);
  const updateExportConfig = useProjectStore((s) => s.updateExportConfig);

  const [wInput, setWInput] = useState('16');
  const [hInput, setHInput] = useState('9');

  if (!open || !project) return null;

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
          <h3>画布尺寸</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="panel-field">
            <label>比例预设</label>
            <div className="ratio-presets">
              {RATIOS.map((r) => (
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
              <label>自定义比例（宽 : 高）</label>
              <div className="ratio-custom-row">
                <input type="number" min={1} value={wInput}
                  onChange={(e) => setWInput(e.target.value)}
                  onBlur={syncCustomRatio} />
                <span>:</span>
                <input type="number" min={1} value={hInput}
                  onChange={(e) => setHInput(e.target.value)}
                  onBlur={syncCustomRatio} />
                <button className="btn btn-sm btn-primary" onClick={syncCustomRatio}>应用</button>
              </div>
            </div>
          )}

          <div className="canvas-size-info">
            <div>编辑画布：<strong>{editW} × {editH}</strong> px</div>
            <div>导出尺寸：<strong>{exportW} × {exportH}</strong> px</div>
            <div className="canvas-size-hint">编辑时按 1080 短边渲染，导出按所选分辨率</div>
          </div>
        </div>
      </div>
    </div>
  );
}
