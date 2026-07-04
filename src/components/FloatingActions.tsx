import { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '@/store/project';

interface Props {
  onAddText: () => void;
  onEditBackground: () => void;
  onAddLabel: (presetId: string) => void;
}

export function FloatingActions({ onAddText, onEditBackground, onAddLabel }: Props) {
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
