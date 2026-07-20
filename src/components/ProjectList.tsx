import { useState, useEffect } from 'react';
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
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const totalPages = Math.max(1, Math.ceil(projectList.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedProjects = projectList.slice(startIndex, endIndex);

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleGoToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [projectList.length]);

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
    //TODO 获取项目样式
    const style = builtinStyles.find((s) => s.id === styleId);
    if (!style) return {};
    if(style.background?.type === 'color') {
      return {
        backgroundColor: style.background?.value || '#e9e5e5ff',
      };
    }else if(style.background?.type === 'gradient') {
      return {
        background: style.background?.value,
      };
    }
    return {
      backgroundColor: '#e9e5e5ff'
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
        <div>
          <div className="project-grid">
            {paginatedProjects.map((meta) => (
              <div key={meta.id} className="project-card">
                <div className="project-card-preview" style={getStylePreview(meta.styleId)} >
                  {editingId === meta.id ? (
                    <div className="project-card-name-edit">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editingName.trim() !== meta.name && editingName.trim() !== '') {
                            handleRenameSave(meta.id);
                          }
                          if (e.key === 'Escape') handleRenameCancel();
                        }}
                        autoFocus
                        className="project-name-input"
                        // 失焦时自动保存
                        onBlur={() => {
                          if (editingName.trim() !== meta.name && editingName.trim() !== '') {
                            handleRenameSave(meta.id)
                          }
                          handleRenameCancel();
                        }}
                      />
                      {/* <button onClick={() => handleRenameSave(meta.id)} className="btn btn-sm">确定</button>
                      <button onClick={handleRenameCancel} className="btn btn-sm btn-secondary">取消</button> */}
                    </div>
                  ) : (
                    <h3
                      className="project-card-name"
                      onClick={() => handleRenameStart(meta)}
                    >
                      {meta.name}
                    </h3>
                  )}
                </div>

                <div className="project-card-layout">
                    {getLayoutName(meta.layoutId)}
                </div>
                <div className="project-card-body">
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
          <div className="project-pagination">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="btn btn-sm"
            >
              ←
            </button>
            <span className="pagination-info">
              第 {currentPage} / {totalPages} 页
            </span>
            <button
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="btn btn-sm"
            >
              →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
