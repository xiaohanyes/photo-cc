import { useEffect, useState, useCallback, useRef } from 'react';
import { useProjectStore } from '@/store/project';
import type { PhotoAsset } from '@/types';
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
import { ProjectList } from '@/components/ProjectList';
import './App.css';

type Phase = 'loading' | 'home' | 'collage-pick' | 'editor';

/** Decode an image file into a PhotoAsset (async: FileReader + Image). Ticket 02. */
function loadImageFile(file: File, onLoaded: (asset: PhotoAsset) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      onLoaded({
        id: crypto.randomUUID(),
        dataUrl: reader.result as string,
        width: img.width,
        height: img.height,
        fileName: file.name || 'pasted-image',
        fileSize: file.size,
      });
    };
    img.src = reader.result as string;
  };
  reader.readAsDataURL(file);
}

type Selection =
  | { kind: 'slot'; id: string }
  | { kind: 'free'; id: string }
  | { kind: 'text'; id: string }
  | null;

function App() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const bootstrap = useProjectStore((s) => s.bootstrap);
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

  // port 01: startup = migrate legacy single-project storage + load the list,
  // then land on home. Projects are entered explicitly from the list/entries.
  useEffect(() => {
    bootstrap().then(() => {
      setPhase((p) => (p === 'loading' ? 'home' : p));
    });
  }, [bootstrap]);

  useEffect(() => {
    if (project) setPhase('editor');
    else setPhase((p) => (p === 'collage-pick' || p === 'loading' ? p : 'home'));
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

  const addPhotoAsset = useProjectStore((s) => s.addPhotoAsset);

  // Paste-to-import (ticket 02): clipboard images land on the canvas.
  // From home it bootstraps a beautify project first. Focused inputs and
  // non-image clipboard content are left to the browser's default paste.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (phase !== 'home' && phase !== 'editor') return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
      const files = Array.from(e.clipboardData?.items ?? [])
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((f): f is File => f !== null);
      if (files.length === 0) return; // non-image paste: no side effects
      e.preventDefault();
      if (phase === 'home') startBeautify(); // sync init; assets land after decode
      for (const file of files) loadImageFile(file, addPhotoAsset);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [phase, startBeautify, addPhotoAsset]);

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
        <ProjectList />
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
  // Beautify keeps the workspace clean: layers only matter once stacking is possible.
  // port 03: text overlays are layers now, so they count toward the ≥2 threshold.
  const layerCount =
    (project?.freePlacementItems.length ?? 0) + (project?.textOverlays.length ?? 0);
  const showLayerPanel = mode === 'free' && !(project?.scene === 'beautify' && layerCount < 2);

  return (
    <div className="editor">
      <Toolbar
        onOpenExport={() => {
          // port 03: selection outline is a real DOM style now — clear it so the
          // DOM-screenshot export never captures the accent ring.
          setSelection(null);
          setExportDialogOpen(true);
        }}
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
            selectedId={
              selection?.kind === 'free' || selection?.kind === 'text' ? selection.id : null
            }
          />
          <FloatingActions
            onAddText={handleAddText}
            onEditBackground={() => setBgEditorOpen(true)}
            onAddLabel={handleAddLabel}
          />
        </div>
        {showLayerPanel && (
          <LayerPanel
            selectedId={
              selection?.kind === 'free' || selection?.kind === 'text' ? selection.id : null
            }
            onSelect={(id, kind) =>
              setSelection({ kind: kind === 'text' ? 'text' : 'free', id })
            }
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
