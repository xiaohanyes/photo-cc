import { useEffect, useState, useCallback, useRef } from 'react';
import { useProjectStore } from '@/store/project';
import { LayoutSelector } from '@/components/LayoutSelector';
import { StyleSelector } from '@/components/StyleSelector';
import { Canvas } from '@/components/Canvas';
import { PhotoPanel } from '@/components/PhotoPanel';
import { Toolbar } from '@/components/Toolbar';
import { FloatingActions } from '@/components/FloatingActions';
import { BackgroundEditor } from '@/components/BackgroundEditor';
import { TextEditorPanel } from '@/components/TextEditorPanel';
import { SlotInspectorPanel } from '@/components/SlotInspectorPanel';
import { LayerPanel } from '@/components/LayerPanel';
import { ExportDialog } from '@/components/ExportDialog';
import { CanvasSizeDialog } from '@/components/CanvasSizeDialog';
import { ProjectList } from '@/components/ProjectList';
import { migrateLegacyProject } from '@/engine/persistence';
import './App.css';

type Phase = 'loading' | 'home' | 'select-template' | 'editor';

type Selection =
  | { kind: 'slot'; id: string }
  | { kind: 'free'; id: string }
  | { kind: 'text'; id: string }
  | null;

function App() {
  const project = useProjectStore((s) => s.project);
  const loadFromStorage = useProjectStore((s) => s.loadFromStorage);
  const loadProjectList = useProjectStore((s) => s.loadProjectList);
  const styles = useProjectStore((s) => s.styles);
  const addTextOverlay = useProjectStore((s) => s.addTextOverlay);
  const addLabel = useProjectStore((s) => s.addLabel);
  const addFreeItem = useProjectStore((s) => s.addFreeItem);
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const canUndo = useProjectStore((s) => s.canUndo());
  const canRedo = useProjectStore((s) => s.canRedo());

  const [phase, setPhase] = useState<Phase>('loading');
  const [selectedStyleId, setSelectedStyleId] = useState(styles[0]?.id ?? '');
  const [bgEditorOpen, setBgEditorOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [canvasSizeOpen, setCanvasSizeOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const canvasViewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      await migrateLegacyProject();
      await loadProjectList();
      const restored = await loadFromStorage();
      if (restored) {
        setPhase('editor');
      } else {
        setPhase('home');
      }
    };
    init();
  }, [loadFromStorage, loadProjectList]);

  useEffect(() => {
    if (project && phase !== 'editor') {
      setPhase('editor');
    } else {
      setPhase('home');
    }
  }, [project]);

  const removeTextOverlay = useProjectStore((s) => s.removeTextOverlay);
  const removeFreeItem = useProjectStore((s) => s.removeFreeItem);

  // Keyboard: Undo / Redo / Delete selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (isInput) return;
        e.preventDefault();
        if (canUndo) undo();
        return;
      }
      if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        if (isInput) return;
        e.preventDefault();
        if (canRedo) redo();
        return;
      }
      if (!selection || isInput) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selection.kind === 'text') {
          removeTextOverlay(selection.id);
        } else if (selection.kind === 'free') {
          removeFreeItem(selection.id);
        }
        setSelection(null);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selection, removeTextOverlay, removeFreeItem, undo, redo, canUndo, canRedo]);

  const handleAddText = useCallback(() => {
    addTextOverlay();
    const p = useProjectStore.getState().project;
    if (p && p.textOverlays.length > 0) {
      setSelection({ kind: 'text', id: p.textOverlays[p.textOverlays.length - 1]!.id });
    }
  }, [addTextOverlay]);

  const handleAddLabel = useCallback((presetId: string) => {
    const id = addLabel(presetId);
    if (id) setSelection({ kind: 'text', id });
  }, [addLabel]);

  const handleAddToCanvas = useCallback((assetId: string) => {
    const id = addFreeItem(assetId);
    setSelection({ kind: 'free', id });
  }, [addFreeItem]);

  if (phase === 'loading') {
    return <div className="loading">加载中...</div>;
  }

  if (phase === 'home') {
    return (
      <div className="home-page">
        <div className="home-header">
          <h1>Photo CC</h1>
          <p>照片拼贴创作工具</p>
        </div>
        <ProjectList />
        <div className="home-actions">
          <button onClick={() => setPhase('select-template')} className="btn btn-primary btn-large">
            + 新建项目
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'select-template') {
    return (
      <div className="template-select">
        <div className="template-select-header">
          <button onClick={() => setPhase('home')} className="btn btn-secondary">← 返回</button>
          <div>
            <h1>新建项目</h1>
            <p>选择布局和风格开始创作</p>
          </div>
        </div>
        <div className="template-select-panels">
          <LayoutSelector selectedStyleId={selectedStyleId} />
          <StyleSelector selectedId={selectedStyleId} onSelect={setSelectedStyleId} />
        </div>
      </div>
    );
  }

  const mode = project?.mode ?? 'grid';

  return (
    <div className="editor">
      <Toolbar
        onOpenExport={() => setExportDialogOpen(true)}
        onOpenCanvasSize={() => setCanvasSizeOpen(true)}
        onBackHome={() => {
          setPhase('home');
          loadProjectList();
        }}
      />
      <div className="editor-body">
        <PhotoPanel onAddToCanvas={mode === 'free' ? handleAddToCanvas : undefined} />
        <div className="canvas-area">
          <Canvas
            ref={canvasViewportRef}
            onSelectText={(id) => setSelection({ kind: 'text', id })}
            onSelectSlot={(slotId) => setSelection({ kind: 'slot', id: slotId })}
            onSelectFreeItem={(id) => setSelection({ kind: 'free', id })}
          />
          <FloatingActions
            onAddText={handleAddText}
            onEditBackground={() => setBgEditorOpen(true)}
            onAddLabel={handleAddLabel}
          />
        </div>
        {mode === 'free' && (
          <LayerPanel
            selectedId={selection?.kind === 'free' ? selection.id : null}
            onSelect={(id) => setSelection({ kind: 'free', id })}
          />
        )}
        {selection?.kind === 'text' && (
          <TextEditorPanel overlayId={selection.id} onClose={() => setSelection(null)} />
        )}
        {selection?.kind === 'slot' && (
          <SlotInspectorPanel id={selection.id} mode="slot" onClose={() => setSelection(null)} />
        )}
        {selection?.kind === 'free' && (
          <SlotInspectorPanel id={selection.id} mode="free" onClose={() => setSelection(null)} />
        )}
      </div>
      <BackgroundEditor open={bgEditorOpen} onClose={() => setBgEditorOpen(false)} />
      <ExportDialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        canvasRef={canvasViewportRef}
      />
      <CanvasSizeDialog open={canvasSizeOpen} onClose={() => setCanvasSizeOpen(false)} />
    </div>
  );
}

export default App;
