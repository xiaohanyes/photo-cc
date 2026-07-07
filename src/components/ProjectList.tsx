import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import type { ProjectMode } from '@/types';
import type { ProjectMeta } from '@/engine/persistence';
import { builtinLayouts, builtinStyles } from '@/data/index';

const MODE_LABELS: Record<ProjectMode, string> = {
  grid: '网格',
  freeform: '自由布局',
  free: '自由摆放',
};

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleString('sv-SE');
  // return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

export function ProjectList() {
  const projectList = useProjectStore((s) => s.projectList);
  const switchProject = useProjectStore((s) => s.switchProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const renameProject = useProjectStore((s) => s.renameProject);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleRenameStart = (meta: ProjectMeta) => {
    setEditingId(meta.id);
    setEditingName(meta.name);
  };

  const handleRenameSave = (id: string) => {
    if (editingName.trim()) {
      renameProject(id, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleRenameCancel = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`确定删除项目 "${name}" 吗？`)) {
      deleteProject(id);
    }
  };

  const getLayoutName = (layoutId: string) => {
    return builtinLayouts.find((l) => l.id === layoutId)?.name || '未知';
  };

  const getStylePreview = (styleId: string) => {
    const style = builtinStyles.find((s) => s.id === styleId);
    if (!style) return {};
    return {
      backgroundColor: style.background?.type === 'color' ? style.background?.value || '#e9e5e5ff' : '#e9e5e5ff',
    };
  };

  return (
    <div className="project-list">
      <div className="project-list-header">
        <h2>我的项目</h2>
      </div>
      {projectList.length === 0 ? (
        <div className="project-list-empty">
          <p>{"暂无项目，点击 > 新建项目 < 开始创建"}</p>
        </div>
      ) : (
        <div className="project-grid">
          {projectList.map((meta) => (
            <div key={meta.id} className="project-card">
              <div className="project-card-preview" style={getStylePreview(meta.styleId)}>
                <div className="project-card-layout">
                  {getLayoutName(meta.layoutId)}
                </div>
              </div>
              <div className="project-card-body">
                {editingId === meta.id ? (
                  <div className="project-card-name-edit">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameSave(meta.id);
                        if (e.key === 'Escape') handleRenameCancel();
                      }}
                      autoFocus
                      className="project-name-input"
                    />
                    <button onClick={() => handleRenameSave(meta.id)} className="btn btn-sm">确定</button>
                    <button onClick={handleRenameCancel} className="btn btn-sm btn-secondary">取消</button>
                  </div>
                ) : (
                  <h3
                    className="project-card-name"
                    onClick={() => handleRenameStart(meta)}
                  >
                    {meta.name}
                  </h3>
                )}
                <div className="project-card-meta">
                  <span className="project-card-mode">{MODE_LABELS[meta.mode]}</span>
                  <span className="project-card-mode">{formatDate(meta.createdAt)}</span>
                </div>
              </div>
              <div className="project-card-actions">
                <button
                  onClick={() => switchProject(meta.id)}
                  className="btn btn-primary btn-sm"
                >
                  打开
                </button>
                <button
                  onClick={() => handleDelete(meta.id, meta.name)}
                  className="btn btn-danger btn-sm"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
