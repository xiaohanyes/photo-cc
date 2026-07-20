import { useEffect, useState } from 'react';
import { useProjectStore } from '@/store/project';
import type { ProjectMeta } from '@/engine/persistence';
import { useT, useLang } from '@/i18n';

const PAGE_SIZE = 8;

/**
 * port 01: 首页「我的项目」列表 — 卡片式、分页、创建日期、重命名、删除。
 * 点卡片打开对应项目；列表为空时整个区块不渲染（首访保持双场景入口的干净首屏）。
 */
export function ProjectList() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const projectList = useProjectStore((s) => s.projectList);
  const styles = useProjectStore((s) => s.styles);
  const switchProject = useProjectStore((s) => s.switchProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const renameProject = useProjectStore((s) => s.renameProject);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(projectList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  if (projectList.length === 0) return null;

  const visible = projectList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const previewStyle = (meta: ProjectMeta): React.CSSProperties => {
    if (meta.preview) return { background: meta.preview };
    const style = styles.find((s) => s.id === meta.styleId);
    const bg = style?.background;
    if (bg && (bg.type === 'color' || bg.type === 'gradient')) return { background: bg.value };
    return { background: 'var(--surface-2)' };
  };

  const commitRename = (id: string, original: string) => {
    const next = editingName.trim();
    if (next && next !== original) renameProject(id, next);
    setEditingId(null);
    setEditingName('');
  };

  const handleDelete = (meta: ProjectMeta) => {
    if (window.confirm(t('deleteProjectConfirm').replace('{name}', meta.name))) {
      deleteProject(meta.id);
    }
  };

  return (
    <section className="project-list">
      <h2 className="project-list-title">{t('myProjects')}</h2>
      <div className="project-grid">
        {visible.map((meta) => (
          <div
            key={meta.id}
            className="project-card"
            role="button"
            tabIndex={0}
            onClick={() => switchProject(meta.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.target === e.currentTarget) switchProject(meta.id);
            }}
          >
            <div className="project-card-preview" style={previewStyle(meta)}>
              <span className="project-card-scene">
                {meta.scene === 'beautify' ? t('homeBeautifyTitle') : t('homeCollageTitle')}
              </span>
            </div>
            <div className="project-card-body">
              {editingId === meta.id ? (
                <input
                  className="project-card-name-input"
                  value={editingName}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={() => commitRename(meta.id, meta.name)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') {
                      setEditingId(null);
                      setEditingName('');
                    }
                  }}
                />
              ) : (
                <span
                  className="project-card-name"
                  title={t('renameProjectTip')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingId(meta.id);
                    setEditingName(meta.name);
                  }}
                >
                  {meta.name}
                </span>
              )}
              <span className="project-card-date">
                {new Date(meta.createdAt).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US')}
              </span>
            </div>
            <div className="project-card-actions">
              <button
                className="btn btn-sm btn-primary"
                onClick={(e) => {
                  e.stopPropagation();
                  switchProject(meta.id);
                }}
              >
                {t('projectOpen')}
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(meta);
                }}
              >
                {t('projectDelete')}
              </button>
            </div>
          </div>
        ))}
      </div>
      {totalPages > 1 && (
        <div className="project-pagination">
          <button
            className="btn btn-sm"
            disabled={safePage === 1}
            title={t('prevPage')}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ←
          </button>
          <span className="project-pagination-info">
            {t('pageInfo').replace('{a}', String(safePage)).replace('{b}', String(totalPages))}
          </span>
          <button
            className="btn btn-sm"
            disabled={safePage === totalPages}
            title={t('nextPage')}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            →
          </button>
        </div>
      )}
    </section>
  );
}
