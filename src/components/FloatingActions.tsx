import { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '@/store/project';

interface Props {
  onAddText: () => void;
  onEditBackground: () => void;
  onAddLabel: (presetId: string) => void;
  canvasZoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  handToolActive: boolean;
  onToggleHandTool: () => void;
  zoomToolActive: boolean;
  onToggleZoomTool: () => void;
}

export function FloatingActions({
  onAddText,
  onEditBackground,
  onAddLabel,
  canvasZoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  handToolActive,
  onToggleHandTool,
  zoomToolActive,
  onToggleZoomTool,
}: Props) {
  const canUndo = useProjectStore((s) => s.canUndo());
  const canRedo = useProjectStore((s) => s.canRedo());
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const labels = useProjectStore((s) => s.labels);
  const [labelOpen, setLabelOpen] = useState(false);
  const labelWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!labelOpen) return;
    const onClick = (e: MouseEvent) => {
      if (labelWrapRef.current && !labelWrapRef.current.contains(e.target as Node)) {
        setLabelOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [labelOpen]);

  const handlePickLabel = (presetId: string) => {
    onAddLabel(presetId);
    setLabelOpen(false);
  };

  return (
    <div className="floating-actions">
      {/* Zoom controls */}
      <button
        className="fab fab-sm"
        onClick={onZoomOut}
        title="缩小"
      >
        −
      </button>
      <button
        className="fab fab-zoom"
        onClick={onZoomReset}
        title="重置缩放 (100%)"
      >
        {Math.round(canvasZoom * 100)}%
      </button>
      <button
        className="fab fab-sm"
        onClick={onZoomIn}
        title="放大"
      >
        +
      </button>
      {/* Hand tool */}
      <button
        className={`fab fab-sm ${handToolActive ? 'fab-active' : ''}`}
        onClick={onToggleHandTool}
        title="抓手工具 (H)"
      >
        ✋
      </button>
      {/* Zoom tool */}
      <button
        className={`fab fab-sm ${zoomToolActive ? 'fab-active' : ''}`}
        onClick={onToggleZoomTool}
        title="缩放工具 (Z) — 按住左键左滑缩小/右滑放大"
      >
        🔍
      </button>
      <span className="fab-divider" />
      <button
        className="fab"
        onClick={onAddText}
        title="添加文字"
      >
        T
      </button>
      <div className="label-wrap" ref={labelWrapRef}>
        <button
          className="fab"
          onClick={() => setLabelOpen((v) => !v)}
          title="添加标签"
        >
          标签
        </button>
        {labelOpen && (
          <div className="label-picker">
            {labels.map((p) => (
              <button
                key={p.id}
                className="label-picker-item"
                onClick={() => handlePickLabel(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        className="fab"
        onClick={onEditBackground}
        title="调整背景"
      >
        背景
      </button>
      <span className="fab-divider" />
      <button
        className="fab fab-sm"
        disabled={!canUndo}
        onClick={undo}
        title="撤销 (Ctrl+Z)"
      >
        ↩
      </button>
      <button
        className="fab fab-sm"
        disabled={!canRedo}
        onClick={redo}
        title="重做 (Ctrl+Y)"
      >
        ↪
      </button>
    </div>
  );
}
