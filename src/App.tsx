import { useEffect, useState, useCallback, useRef } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';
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
import './App.css';

type Phase = 'loading' | 'home' | 'collage-pick' | 'editor';

type Selection =
  | { kind: 'slot'; id: string }
  | { kind: 'free'; id: string }
  | { kind: 'text'; id: string }
  | null;

function App() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const loadFromStorage = useProjectStore((s) => s.loadFromStorage);
  const init = useProjectStore((s) => s.init);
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
    loadFromStorage().then((restored) => {
      if (!restored) setPhase('home');
    });
  }, [loadFromStorage]);

  useEffect(() => {
    if (project) setPhase('editor');
    else setPhase((p) => (p === 'collage-pick' ? p : 'home'));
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

  const startBeautify = useCallback(() => {
    // Beautify = 1-slot collage at engine level; real preset flow lands in M2
    init('single', 'minimal', 'beautify');
  }, [init]);

  if (phase === 'loading') {
    return <div className="loading">{t('loading')}</div>;
  }

  if (phase === 'home') {
    return (
      <div className="home">
        <h1>Photo CC</h1>
        <p className="home-tagline">{t('tagline')}</p>
        <div className="home-cards">
          <button className="home-card" onClick={startBeautify}>
            <h2>{t('homeBeautifyTitle')}</h2>
            <p>{t('homeBeautifyDesc')}</p>
          </button>
          <button className="home-card" onClick={() => setPhase('collage-pick')}>
            <h2>
              {t('homeCollageTitle')}
              <span className="beta-badge">{t('beta')}</span>
            </h2>
            <p>{t('homeCollageDesc')}</p>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'collage-pick') {
    return (
      <div className="template-select">
        <button className="btn btn-back" onClick={() => setPhase('home')}>{t('back')}</button>
        <h1>Photo CC</h1>
        <p>{t('collagePickHint')}</p>
        <div className="template-select-panels">
          <LayoutSelector selectedStyleId={selectedStyleId} />
          <StyleSelector selectedId={selectedStyleId} onSelect={setSelectedStyleId} />
        </div>
      </div>
    );
  }

  const mode = project?.mode ?? 'grid';
  // Beautify keeps the workspace clean: layers only matter once stacking is possible
  const showLayerPanel =
    mode === 'free' &&
    !(project?.scene === 'beautify' && (project?.freePlacementItems.length ?? 0) < 2);

  return (
    <div className="editor">
      <Toolbar
        onOpenExport={() => setExportDialogOpen(true)}
        onOpenCanvasSize={() => setCanvasSizeOpen(true)}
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
        {showLayerPanel && (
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
