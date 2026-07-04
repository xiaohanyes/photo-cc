import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import type { TextOverlay, TextStyle } from '@/types';

const FONT_FAMILIES = [
  'PingFang SC, Microsoft YaHei, sans-serif',
  'SimSun, serif',
  'KaiTi, serif',
  'Georgia, serif',
  'Helvetica Neue, Arial, sans-serif',
];

interface Props {
  overlayId: string | null;
  onClose: () => void;
}

export function TextEditor({ overlayId, onClose }: Props) {
  const project = useProjectStore((s) => s.project);
  const updateTextOverlay = useProjectStore((s) => s.updateTextOverlay);
  const removeTextOverlay = useProjectStore((s) => s.removeTextOverlay);

  const overlay = project?.textOverlays.find((o) => o.id === overlayId) ?? null;

  if (!overlay) return null;

  const s = overlay.style;

  const handleChange = (patch: Partial<TextOverlay>) => {
    updateTextOverlay(overlay.id, patch);
  };

  const handleStyleChange = (patch: Partial<TextStyle>) => {
    updateTextOverlay(overlay.id, { style: patch } as Partial<TextOverlay>);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>编辑文字</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <textarea
            className="text-content-input"
            value={overlay.content}
            onChange={(e) => handleChange({ content: e.target.value })}
            rows={3}
          />

          <div className="editor-row">
            <label>字体</label>
            <select
              value={s.fontFamily}
              onChange={(e) => handleStyleChange({ fontFamily: e.target.value })}
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>{f.split(',')[0]}</option>
              ))}
            </select>
          </div>

          <div className="editor-row editor-row-3">
            <div className="editor-field">
              <label>字号</label>
              <input
                type="number"
                min={8}
                max={200}
                value={s.fontSize}
                onChange={(e) => handleStyleChange({ fontSize: Number(e.target.value) })}
              />
            </div>
            <div className="editor-field">
              <label>字重</label>
              <select
                value={s.fontWeight}
                onChange={(e) => handleStyleChange({ fontWeight: Number(e.target.value) })}
              >
                <option value={400}>常规</option>
                <option value={700}>粗体</option>
                <option value={900}>特粗</option>
              </select>
            </div>
            <div className="editor-field">
              <label>对齐</label>
              <select
                value={s.textAlign}
                onChange={(e) => handleStyleChange({ textAlign: e.target.value as TextStyle['textAlign'] })}
              >
                <option value="left">左</option>
                <option value="center">中</option>
                <option value="right">右</option>
              </select>
            </div>
          </div>

          <div className="editor-row">
            <label>颜色</label>
            <input
              type="color"
              value={s.color}
              onChange={(e) => handleStyleChange({ color: e.target.value })}
            />
          </div>

          <div className="editor-row editor-row-2">
            <div className="editor-field">
              <label>描边色</label>
              <input
                type="color"
                value={s.strokeColor}
                onChange={(e) => handleStyleChange({ strokeColor: e.target.value })}
              />
            </div>
            <div className="editor-field">
              <label>描边粗细</label>
              <input
                type="number"
                min={0}
                max={10}
                value={s.strokeWidth}
                onChange={(e) => handleStyleChange({ strokeWidth: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="editor-row">
            <label>背景色</label>
            <input
              type="color"
              value={s.backgroundColor === 'transparent' ? '#ffffff' : s.backgroundColor}
              onChange={(e) => handleStyleChange({ backgroundColor: e.target.value })}
            />
            <button
              className="btn btn-sm"
              onClick={() => handleStyleChange({ backgroundColor: 'transparent' })}
            >
              清除
            </button>
          </div>

          <button
            className="btn btn-danger"
            onClick={() => {
              removeTextOverlay(overlay.id);
              onClose();
            }}
          >
            删除文字
          </button>
        </div>
      </div>
    </div>
  );
}
