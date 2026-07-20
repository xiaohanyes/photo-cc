import { useRef, useState, useEffect } from 'react';
import { useProjectStore } from '@/store/project';
import type { ProjectMode } from '@/types';

interface Props {
  onOpenExport: () => void;
  onOpenCanvasSize: () => void;
  onBackHome: () => void;
}

const MODE_LABELS: Record<ProjectMode, string> = {
  grid: '网格',
  freeform: '自由布局',
  free: '自由摆放',
};

export function Toolbar({ onOpenExport, onOpenCanvasSize, onBackHome }: Props) {
  const canUndo = useProjectStore((s) => s.canUndo());
  const canRedo = useProjectStore((s) => s.canRedo());
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const exportToFile = useProjectStore((s) => s.exportToFile);
  const importFromFile = useProjectStore((s) => s.importFromFile);
  const mode = useProjectStore((s) => s.project?.mode ?? 'grid');
  const saveStatus = useProjectStore((s) => s.saveStatus);
  const setMode = useProjectStore((s) => s.setMode);
  const projectName = useProjectStore((s) =>
    s.project ? s.project.name : '',
  );
  const renameCurrentProject = useProjectStore((s) => s.renameCurrentProject);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingName, setEditingName] = useState<string | null>(null);

  useEffect(() => {
    if (editingName === null) setEditingName(projectName);
  }, [projectName, editingName]);

  const commitRename = () => {
    if (editingName !== null && editingName.trim() && editingName !== projectName) {
      renameCurrentProject(editingName);
    } else {
      setEditingName(projectName);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await importFromFile(file);
      } catch (err) {
        alert(err instanceof Error ? err.message : '导入失败');
      }
    }
    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <button onClick={onBackHome} className="toolbar-back" title="返回首页">←</button>
      <input
        className="toolbar-title"
        value={editingName ?? projectName}
        onChange={(e) => setEditingName(e.target.value)}
        onBlur={commitRename}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setEditingName(projectName);
            e.currentTarget.blur();
          }
        }}
      />
      <span className="toolbar-save-status" title={
        saveStatus === 'saved' ? '已自动保存' :
        saveStatus === 'saving' ? '正在保存...' : '未保存'
      }>
        {saveStatus === 'saved' ? '✓ 已保存' :
         saveStatus === 'saving' ? '⟳ 保存中...' : '! 未保存'}
      </span>
      <div className="toolbar-mode">
        <span className="toolbar-mode-label">模式：</span>
        <select value={mode} onChange={(e) => setMode(e.target.value as ProjectMode)}>
          {(['grid', 'freeform', 'free'] as ProjectMode[]).map((m) => (
            <option key={m} value={m}>{MODE_LABELS[m]}</option>
          ))}
        </select>
      </div>
      <div className="toolbar-actions">
        <button onClick={onOpenCanvasSize} title="画布尺寸">画布尺寸</button>
        <button disabled={!canUndo} onClick={undo} title="撤销 (Ctrl+Z)">↩</button>
        <button disabled={!canRedo} onClick={redo} title="重做 (Ctrl+Y)">↪</button>
        <button onClick={onOpenExport} title="导出图片">导出图片</button>
        <button onClick={exportToFile} title="导出 .pcc 项目文件">保存项目</button>
        <button onClick={handleImportClick} title="导入 .pcc 项目文件">导入项目</button>
        <button onClick={onBackHome} title="返回首页">项目列表</button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pcc,application/json"
        hidden
        onChange={handleFileChange}
      />
    </div>
  );
}
