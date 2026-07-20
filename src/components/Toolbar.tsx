import { useRef, useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT, useLang } from '@/i18n';
import type { ProjectMode } from '@/types';

interface Props {
  onOpenExport: () => void;
  onOpenCanvasSize: () => void;
}

export function Toolbar({ onOpenExport, onOpenCanvasSize }: Props) {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  const canUndo = useProjectStore((s) => s.canUndo());
  const canRedo = useProjectStore((s) => s.canRedo());
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const exportToFile = useProjectStore((s) => s.exportToFile);
  const importFromFile = useProjectStore((s) => s.importFromFile);
  const closeProject = useProjectStore((s) => s.closeProject);
  const mode = useProjectStore((s) => s.project?.mode ?? 'grid');
  const scene = useProjectStore((s) => s.project?.scene ?? 'collage');
  const saveStatus = useProjectStore((s) => s.saveStatus); // port 04
  const setMode = useProjectStore((s) => s.setMode);
  // port 01: editable project name, synced with the home list via renameCurrentProject
  const projectName = useProjectStore((s) => s.project?.name ?? '');
  const renameCurrentProject = useProjectStore((s) => s.renameCurrentProject);
  const [editingName, setEditingName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitRename = () => {
    if (editingName !== null && editingName.trim() && editingName.trim() !== projectName) {
      renameCurrentProject(editingName);
    }
    setEditingName(null);
  };

  const modeLabels: Record<ProjectMode, string> = {
    grid: t('modeGrid'),
    freeform: t('modeFreeform'),
    free: t('modeFree'),
  };

  // port 04: auto-save badge follows the store's IndexedDB save lifecycle
  const saveStatusLabels = {
    saved: `✓ ${t('saveStatusSaved')}`,
    saving: `⟳ ${t('saveStatusSaving')}`,
    unsaved: t('saveStatusUnsaved'),
  } as const;

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await importFromFile(file);
      } catch (err) {
        alert(err instanceof Error ? err.message : t('importFailed'));
      }
    }
    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <button className="toolbar-back" onClick={closeProject} title={t('backHomeTip')}>
        ← {t('backHome')}
      </button>
      {editingName === null ? (
        <button
          className="toolbar-title"
          title={t('renameProjectTip')}
          onClick={() => setEditingName(projectName)}
        >
          {projectName}
        </button>
      ) : (
        <input
          className="toolbar-title-input"
          value={editingName}
          autoFocus
          onChange={(e) => setEditingName(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') setEditingName(null);
          }}
        />
      )}
      <span
        className={`toolbar-save-status is-${saveStatus}`}
        title={t('autoSaveTip')}
      >
        {saveStatusLabels[saveStatus]}
      </span>
      {scene === 'collage' && (
        <div className="toolbar-mode">
          <span className="toolbar-mode-label">{t('mode')}</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as ProjectMode)}>
            {(['grid', 'freeform', 'free'] as ProjectMode[]).map((m) => (
              <option key={m} value={m}>{modeLabels[m]}</option>
            ))}
          </select>
        </div>
      )}
      <div className="toolbar-actions">
        <button onClick={onOpenCanvasSize} title={t('canvasSize')}>{t('canvasSize')}</button>
        <button disabled={!canUndo} onClick={undo} title={t('undoTip')}>↩</button>
        <button disabled={!canRedo} onClick={redo} title={t('redoTip')}>↪</button>
        <button onClick={onOpenExport} title={t('exportImage')}>{t('exportImage')}</button>
        <button onClick={exportToFile} title={t('saveProjectTip')}>{t('saveProject')}</button>
        <button onClick={handleImportClick} title={t('importProjectTip')}>{t('importProject')}</button>
        <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} title="Language">
          {lang === 'zh' ? 'EN' : '中'}
        </button>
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
