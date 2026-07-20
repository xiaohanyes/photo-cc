import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  Project,
  ProjectMode,
  Layout,
  StyleTheme,
  PhotoAsset,
  SlotInstance,
  TextOverlay,
  PhotoAdjustment,
  ExportConfig,
  BorderConfig,
  ShadowConfig,
  FreePlacementItem,
  FillMode,
  CanvasSize,
} from '@/types';
import {
  DEFAULT_ADJUSTMENT,
  DEFAULT_EXPORT_CONFIG,
  DEFAULT_CANVAS_SIZE,
  editingCanvasSize,
} from '@/types';
import { builtinLayouts } from '@/data/layouts';
import { builtinStyles } from '@/data/styles';
import { builtinLabels, type LabelPreset } from '@/data/labels';
import { generateId } from '@/lib/id';
import {
  saveProject,
  loadProject,
  deleteProject,
  exportProjectFile,
  parseProjectFile,
  saveProjectById,
  loadProjectById,
  deleteProjectById,
  listProjectMetas,
  migrateLegacyProject,
} from '@/engine/persistence';

const MAX_UNDO_DEPTH = 50;

const BASE_TEXT_STYLE: TextOverlay['style'] = {
  fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
  fontSize: 24,
  fontWeight: 400,
  color: '#000000',
  textAlign: 'center',
  strokeColor: 'transparent',
  strokeWidth: 0,
  shadow: null,
  backgroundColor: 'transparent',
  padding: 0,
  borderRadius: 0,
  borderColor: 'transparent',
  borderWidth: 0,
};

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function snapshot(state: ProjectStore): ProjectStore {
  const project = state.project;
  if (!project) return state;
  return {
    ...state,
    undoStack: [...state.undoStack.slice(-(MAX_UNDO_DEPTH - 1)), clone(project)],
    redoStack: [],
  };
}

/**
 * Push undo only when no transaction is in progress.
 * Use beginTransaction() at drag start to capture one snapshot,
 * then drag-move updates call updateQuiet() which mutates state without pushing.
 */
function pushUndo(state: ProjectStore): ProjectStore {
  if (state.transactionActive) return state;
  return snapshot(state);
}

/** Migrate legacy project from older schema to current shape. */
function migrateProject(raw: Project): Project {
  const out: Project = { ...raw };
  if (!out.mode) {
    // Heuristic: freeform layout id => freeform mode; else grid
    const layout = builtinLayouts.find((l) => l.id === out.layoutId);
    out.mode = layout?.type === 'freeform' ? 'freeform' : 'grid';
  }
  if (!out.name) out.name = `项目 ${out.id.slice(0, 8)}`;
  if (!out.freePlacementItems) out.freePlacementItems = [];
  if (!out.canvasSize) out.canvasSize = { ...DEFAULT_CANVAS_SIZE };
  if (!out.slots) out.slots = [];
  if (!out.groups) out.groups = [];
  out.freePlacementItems = out.freePlacementItems.map((item) => ({
    ...item,
    name: item.name || '',
    visible: item.visible ?? true,
    locked: item.locked ?? false,
    opacity: item.opacity ?? 1,
  }));
  out.textOverlays = out.textOverlays.map((overlay) => ({
    ...overlay,
    name: overlay.name || '',
    visible: overlay.visible ?? true,
    locked: overlay.locked ?? false,
    opacity: overlay.opacity ?? 1,
  }));
  // Migrate legacy exportConfig { size, format, quality } → { aspectRatio, resolution, format, quality }
  const ec = out.exportConfig as Partial<ExportConfig> & { size?: string };
  if (ec.size && !ec.aspectRatio) {
    const legacy = ec as { size: string; format: ExportConfig['format']; quality: number };
    out.exportConfig = {
      aspectRatio: legacy.size as ExportConfig['aspectRatio'],
      resolution: '2048',
      format: legacy.format ?? 'png',
      quality: legacy.quality ?? 1,
    };
  }
  return out;
}

function createProject(layoutId: string, styleId: string, name?: string): Project {
  const layout = builtinLayouts.find((l) => l.id === layoutId);
  if (!layout) throw new Error(`Layout not found: ${layoutId}`);
  const id = generateId();
  return {
    id,
    name: name || `项目 ${id.slice(0, 8)}`,
    mode: layout.type === 'freeform' ? 'freeform' : 'grid',
    layoutId,
    styleId,
    customBackground: null,
    slots: layout.slots.map((slot) => ({
      slotId: slot.id,
      photoAssetId: null,
      adjustment: { ...DEFAULT_ADJUSTMENT },
      borderOverride: 'borderOverride' in slot ? slot.borderOverride ?? null : null,
      shadowOverride: 'shadowOverride' in slot ? slot.shadowOverride ?? null : null,
      cornerRadiusOverride: 'cornerRadiusOverride' in slot ? slot.cornerRadiusOverride ?? null : null,
    })),
    freePlacementItems: [],
    textOverlays: [],
    photoAssets: [],
    canvasSize: { ...DEFAULT_CANVAS_SIZE },
    exportConfig: { ...DEFAULT_EXPORT_CONFIG },
    groups: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/** Smart migration: convert existing slots → freePlacementItems preserving layout position. */
function slotsToFreeItems(project: Project): FreePlacementItem[] {
  const layout = builtinLayouts.find((l) => l.id === project.layoutId);
  if (!layout) return [];

  const result: FreePlacementItem[] = [];
  let z = 0;
  for (const s of project.slots) {
    if (!s.photoAssetId) continue;
    const slotDef = layout.slots.find((d) => d.id === s.slotId);
    if (!slotDef) continue;
    let rect: { x: number; y: number; width: number; height: number };
    if (layout.type === 'grid') {
      const gs = slotDef as { row: number; col: number; rowSpan: number; colSpan: number };
      rect = gridSlotPct(gs, layout.rows, layout.cols);
    } else {
      const fs = slotDef as { x: number; y: number; width: number; height: number };
      rect = { x: fs.x, y: fs.y, width: fs.width, height: fs.height };
    }
    const asset = project.photoAssets.find((a) => a.id === s.photoAssetId);
    const aspect = asset && asset.height ? asset.width / asset.height : 1;
    const item: FreePlacementItem = {
      id: generateId(),
      layerType: 'photo',
      name: asset?.fileName || '',
      visible: true,
      locked: false,
      opacity: 1,
      photoAssetId: s.photoAssetId,
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.width / aspect,
      rotation: 0,
      zIndex: z++,
      fillMode: 'cover',
      lockAspectRatio: false,
      adjustment: { ...s.adjustment },
      borderOverride: s.borderOverride ?? null,
      shadowOverride: s.shadowOverride ?? null,
      cornerRadiusOverride: s.cornerRadiusOverride ?? null,
    };
    result.push(item);
  }
  return result;
}

function gridSlotPct(
  slot: { row: number; col: number; rowSpan: number; colSpan: number },
  rows: number,
  cols: number,
): { x: number; y: number; width: number; height: number } {
  return {
    x: (slot.col / cols) * 100,
    y: (slot.row / rows) * 100,
    width: (slot.colSpan / cols) * 100,
    height: (slot.rowSpan / rows) * 100,
  };
}

export interface ProjectStore {
  project: Project | null;
  projectList: import('@/engine/persistence').ProjectMeta[];
  layouts: Layout[];
  styles: StyleTheme[];
  labels: LabelPreset[];
  undoStack: Project[];
  redoStack: Project[];
  transactionActive: boolean;
  saveStatus: 'saved' | 'unsaved' | 'saving';

  init: (layoutId: string, styleId: string, name?: string) => void;

  setMode: (mode: ProjectMode) => void;
  renameCurrentProject: (name: string) => void;
  setLayout: (layoutId: string) => void;
  setStyle: (styleId: string) => void;
  setCustomBackground: (dataUrl: string | null) => void;
  setCanvasSize: (size: CanvasSize) => void;

  addPhotoAsset: (asset: PhotoAsset) => void;
  deletePhotoAsset: (id: string) => void;
  assignPhotoToSlot: (slotId: string, assetId: string) => void;
  removePhotoFromSlot: (slotId: string) => void;
  updateAdjustment: (slotId: string, patch: Partial<PhotoAdjustment>) => void;
  updateSlotBorderOverride: (slotId: string, border: BorderConfig | null) => void;
  updateSlotShadowOverride: (slotId: string, shadow: ShadowConfig | null) => void;
  updateSlotCornerRadiusOverride: (slotId: string, r: number | null) => void;

  // Free Placement actions
  addFreeItem: (assetId: string, at?: { x: number; y: number }) => string;
  scatterAllPhotos: () => void;
  removeFreeItem: (id: string) => void;
  updateFreeItem: (id: string, patch: Partial<FreePlacementItem>) => void;
  replaceFreeItemPhoto: (id: string, assetId: string) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  reorderFreeItems: (orderedIds: string[]) => void;

  addTextOverlay: () => void;
  addLabel: (presetId: string) => string;
  updateTextOverlay: (id: string, patch: Partial<TextOverlay>) => void;
  removeTextOverlay: (id: string) => void;

  updateExportConfig: (patch: Partial<ExportConfig>) => void;

  // Undo transaction API
  beginTransaction: () => void;
  endTransaction: () => void;

  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  setProject: (project: Project) => void;
  loadFromStorage: () => Promise<boolean>;
  exportToFile: () => void;
  importFromFile: (file: File) => Promise<void>;
  resetProject: () => Promise<void>;

  // Project list management
  loadProjectList: () => Promise<void>;
  switchProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  renameProject: (id: string, name: string) => Promise<void>;

  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  updateLayerOpacity: (id: string, opacity: number) => void;
  renameLayer: (id: string, name: string) => void;
  moveLayerToGroup: (layerId: string, groupId: string) => void;
  updateLayer: (layerId: string, update: import('@/types/layer').LayerUpdate) => void;
  createGroup: (name: string) => string;
  deleteGroup: (id: string) => void;
  toggleGroupExpanded: (id: string) => void;
  toggleGroupVisibility: (id: string) => void;
  toggleGroupLock: (id: string) => void;
  reorderGroups: (orderedIds: string[]) => void;
  updateGroupParent: (id: string, parentId?: string) => void;
  moveLayerOrGroup: (sourceId: string, sourceType: 'layer' | 'group', targetId: string, targetType: 'layer' | 'group', position: 'before' | 'inside' | 'after') => void;
}

export const useProjectStore = create(
  subscribeWithSelector<ProjectStore>((set, get) => ({
    project: null,
    projectList: [],
    layouts: builtinLayouts,
    styles: builtinStyles,
    labels: builtinLabels,
    undoStack: [],
    redoStack: [],
    transactionActive: false,
    saveStatus: 'saved',

    init: (layoutId, styleId, name) => {
      set({ project: createProject(layoutId, styleId, name), undoStack: [], redoStack: [] });
    },

    setMode: (mode) => {
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        if (prev.mode === mode) return state;
        const next = pushUndo(state);
        let project: Project = { ...prev, mode, updatedAt: Date.now() };

        // Switch layoutId to a representative one of the target mode
        // (only if current layout doesn't already match the target type)
        const currentLayout = builtinLayouts.find((l) => l.id === prev.layoutId);
        const currentLayoutType = currentLayout?.type;
        const wantsGrid = mode === 'grid';
        const wantsFreeform = mode === 'freeform';
        if (wantsGrid && currentLayoutType !== 'grid') {
          const firstGrid = builtinLayouts.find((l) => l.type === 'grid');
          if (firstGrid) {
            project.layoutId = firstGrid.id;
            project.slots = firstGrid.slots.map((slot) => ({
              slotId: slot.id,
              photoAssetId: null,
              adjustment: { ...DEFAULT_ADJUSTMENT },
            }));
          }
        } else if (wantsFreeform && currentLayoutType !== 'freeform') {
          const firstFree = builtinLayouts.find((l) => l.type === 'freeform');
          if (firstFree) {
            project.layoutId = firstFree.id;
            project.slots = firstFree.slots.map((slot) => ({
              slotId: slot.id,
              photoAssetId: null,
              adjustment: { ...DEFAULT_ADJUSTMENT },
              borderOverride: 'borderOverride' in slot ? slot.borderOverride ?? null : null,
              shadowOverride: 'shadowOverride' in slot ? slot.shadowOverride ?? null : null,
              cornerRadiusOverride: 'cornerRadiusOverride' in slot ? slot.cornerRadiusOverride ?? null : null,
            }));
          }
        }

        // Smart migration: grid/freeform → free converts slots to free items
        if (mode === 'free') {
          const existing = prev.freePlacementItems;
          const fromSlots = slotsToFreeItems(prev);
          const merged = [...existing, ...fromSlots];
          project = { ...project, freePlacementItems: merged, slots: [] };
        }
        return { ...next, project };
      });
    },

    renameCurrentProject: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        if (prev.name === trimmed) return state;
        return { project: { ...prev, name: trimmed, updatedAt: Date.now() } };
      });
      get().loadProjectList();
    },

    setLayout: (layoutId) => {
      const layout = builtinLayouts.find((l) => l.id === layoutId);
      if (!layout) return;
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const next = pushUndo(state);
        const newSlots: SlotInstance[] = layout.slots.map((slot) => {
          const existing = prev.slots.find((s) => s.slotId === slot.id);
          if (existing) return existing;
          // Apply preset style overrides for freeform layouts
          const presetStyle = 'borderOverride' in slot ? slot : null;
          return {
            slotId: slot.id,
            photoAssetId: null,
            adjustment: { ...DEFAULT_ADJUSTMENT },
            borderOverride: presetStyle?.borderOverride ?? null,
            shadowOverride: presetStyle?.shadowOverride ?? null,
            cornerRadiusOverride: presetStyle?.cornerRadiusOverride ?? null,
          };
        });
        // Apply randomRotation preset once at selection time
        if (layout.type === 'freeform') {
          for (const s of newSlots) {
            const slotDef = layout.slots.find((d) => d.id === s.slotId);
            const rr = slotDef && 'randomRotation' in slotDef ? slotDef.randomRotation : null;
            if (rr) {
              const [lo, hi] = rr;
              const rot = lo + Math.random() * (hi - lo);
              s.adjustment = { ...s.adjustment, rotation: Math.round(rot) };
            }
          }
        }
        return {
          ...next,
          project: {
            ...prev,
            mode: layout.type === 'freeform' ? 'freeform' : 'grid',
            layoutId,
            slots: newSlots,
            updatedAt: Date.now(),
          },
        };
      });
    },

    setStyle: (styleId) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: { ...state.project, styleId, customBackground: null, updatedAt: Date.now() },
        };
      });
    },

    setCustomBackground: (dataUrl) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: { ...state.project, customBackground: dataUrl, updatedAt: Date.now() },
        };
      });
    },

    setCanvasSize: (size) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: { ...state.project, canvasSize: size, updatedAt: Date.now() },
        };
      });
    },

    addPhotoAsset: (asset) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            photoAssets: [...state.project.photoAssets, asset],
            updatedAt: Date.now(),
          },
        };
      });
    },

    deletePhotoAsset: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            photoAssets: state.project.photoAssets.filter((a) => a.id !== id),
            updatedAt: Date.now(),
          },
        };
      });
    },

    assignPhotoToSlot: (slotId, assetId) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId
                ? { ...s, photoAssetId: assetId, adjustment: { ...DEFAULT_ADJUSTMENT } }
                : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    removePhotoFromSlot: (slotId) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId
                ? { ...s, photoAssetId: null, adjustment: { ...DEFAULT_ADJUSTMENT } }
                : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateAdjustment: (slotId, patch) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId
                ? { ...s, adjustment: { ...s.adjustment, ...patch } }
                : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateSlotBorderOverride: (slotId, border) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId ? { ...s, borderOverride: border } : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateSlotShadowOverride: (slotId, shadow) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId ? { ...s, shadowOverride: shadow } : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateSlotCornerRadiusOverride: (slotId, r) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            slots: state.project.slots.map((s) =>
              s.slotId === slotId ? { ...s, cornerRadiusOverride: r } : s,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    addFreeItem: (assetId, at) => {
      const id = generateId();
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const next = pushUndo(state);
        const asset = prev.photoAssets.find((a) => a.id === assetId);
        const aspect = asset && asset.height ? asset.width / asset.height : 1;
        // Initial width: 30% of canvas width. Height must preserve the image's
        // aspect ratio — but height is stored as % of canvas height, so we must
        // convert using the canvas's own w/h ratio (a 30%-wide square on a 16:9
        // canvas is NOT 30% tall; it's 30% × (16/9) % tall).
        const width = 30;
        const [editW, editH] = editingCanvasSize(prev.exportConfig);
        const canvasAspect = editW / editH;
        const height = (width * canvasAspect) / aspect;
        const x = at?.x ?? Math.max(0, 50 - width / 2);
        const y = at?.y ?? Math.max(0, 50 - height / 2);
        const item: FreePlacementItem = {
          id,
          layerType: 'photo',
          photoAssetId: assetId,
          name: asset?.fileName || `照片 ${id.slice(0, 4)}`,
          x,
          y,
          width,
          height,
          rotation: 0,
          zIndex: prev.freePlacementItems.length,
          fillMode: 'cover',
          lockAspectRatio: false,
          adjustment: { ...DEFAULT_ADJUSTMENT },
          borderOverride: null,
          shadowOverride: null,
          cornerRadiusOverride: null,
          visible: true,
          locked: false,
          opacity: 1,
        };
        return {
          ...next,
          project: {
            ...prev,
            freePlacementItems: [...prev.freePlacementItems, item],
            updatedAt: Date.now(),
          },
        };
      });
      return id;
    },

    scatterAllPhotos: () => {
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const next = pushUndo(state);
        const [editW, editH] = editingCanvasSize(prev.exportConfig);
        const canvasAspect = editW / editH;

        function randomParam(height: number,width:number){
          const aspect = height ? width / height : 1;
            width = 25 + Math.random() * 10;
            // Preserve image aspect: height % = width % × (canvasW/canvasH) / imageAspect
            height = (width * canvasAspect) / aspect;
            const x = 5 + Math.random() * Math.max(0, 90 - width);
            const y = 5 + Math.random() * Math.max(0, 90 - height);
            const rot = -15 + Math.random() * 30;
            return {
              x,
              y,
              width,
              height,
              rotation: Math.round(rot),
            };
        }
        
        let items;
        if (prev.freePlacementItems && prev.freePlacementItems.length === 0) {
          items = prev.photoAssets.map((asset, i) => {
            return {
              id: generateId(),
              layerType: 'photo',
              photoAssetId: asset.id,
              zIndex: i,
              fillMode: 'cover' as FillMode,
              lockAspectRatio: false,
              adjustment: { ...DEFAULT_ADJUSTMENT },
              borderOverride: {
                width: 8,
                color: '#ffffff',
                style: 'solid' as const,
              },
              shadowOverride: {
                offsetX: 2,
                offsetY: 6,
                blur: 14,
                spread: 0,
                color: 'rgba(0,0,0,0.25)',
              },
              cornerRadiusOverride: 2,
              visible: true,
              locked: false,
              opacity: 1,
              name: asset?.fileName || '',
              ...randomParam(asset.height,asset.width),
            } satisfies FreePlacementItem;
          });
        } else {
          items = prev.freePlacementItems.map((item)=>{
            const {x,y,rotation} = randomParam(item.height,item.width);
            return {
              ...item,
              x,
              y,
              rotation
            }
          });
        }
        
        return {
          ...next,
          project: {
            ...prev,
            mode: 'free',
            freePlacementItems: items,
            slots: [],
            updatedAt: Date.now(),
          },
        };
      });
    },

    removeFreeItem: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: state.project.freePlacementItems.filter((i) => i.id !== id),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateFreeItem: (id, patch) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: state.project.freePlacementItems.map((i) =>
              i.id === id ? { ...i, ...patch } : i,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    replaceFreeItemPhoto: (id, assetId) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: state.project.freePlacementItems.map((i) =>
              i.id === id
                ? { ...i, photoAssetId: assetId, adjustment: { ...DEFAULT_ADJUSTMENT } }
                : i,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    bringForward: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const items = [...state.project.freePlacementItems].sort((a, b) => a.zIndex - b.zIndex);
        const idx = items.findIndex((i) => i.id === id);
        if (idx < 0 || idx === items.length - 1) return { ...next, project: state.project };
        [items[idx], items[idx + 1]] = [items[idx + 1]!, items[idx]!];
        const reordered = items.map((i, zi) => ({ ...i, zIndex: zi }));
        return {
          ...next,
          project: { ...state.project, freePlacementItems: reordered, updatedAt: Date.now() },
        };
      });
    },

    sendBackward: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const items = [...state.project.freePlacementItems].sort((a, b) => a.zIndex - b.zIndex);
        const idx = items.findIndex((i) => i.id === id);
        if (idx <= 0) return { ...next, project: state.project };
        [items[idx], items[idx - 1]] = [items[idx - 1]!, items[idx]!];
        const reordered = items.map((i, zi) => ({ ...i, zIndex: zi }));
        return {
          ...next,
          project: { ...state.project, freePlacementItems: reordered, updatedAt: Date.now() },
        };
      });
    },

    reorderFreeItems: (orderedIds) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const byId = new Map(state.project.freePlacementItems.map((i) => [i.id, i]));
        const reordered = orderedIds
          .map((id, zi) => {
            const item = byId.get(id);
            return item ? { ...item, zIndex: zi } : null;
          })
          .filter((v): v is FreePlacementItem => v !== null);
        return {
          ...next,
          project: { ...state.project, freePlacementItems: reordered, updatedAt: Date.now() },
        };
      });
    },

    addTextOverlay: () => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const id = generateId();
        const maxZ = Math.max(0, ...state.project.freePlacementItems.map((i) => i.zIndex), ...state.project.textOverlays.map((o) => o.zIndex));
        const overlay: TextOverlay = {
          id,
          layerType: 'text',
          type: 'text',
          name: `文本 ${id.slice(0, 4)}`,
          content: '文本',
          x: 50,
          y: 50,
          width: 0,
          rotation: 0,
          style: { ...BASE_TEXT_STYLE },
          visible: true,
          locked: false,
          opacity: 1,
          zIndex: maxZ + 1,
        };
        return {
          ...next,
          project: {
            ...state.project,
            textOverlays: [...state.project.textOverlays, overlay],
            updatedAt: Date.now(),
          },
        };
      });
    },

    addLabel: (presetId) => {
      const preset = builtinLabels.find((p) => p.id === presetId);
      if (!preset) return '';
      const id = generateId();
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const maxZ = Math.max(0, ...state.project.freePlacementItems.map((i) => i.zIndex), ...state.project.textOverlays.map((o) => o.zIndex));
        const overlay: TextOverlay = {
          id,
          layerType: 'text',
          zIndex: maxZ + 1,
          type: 'label',
          name: `标签 ${id.slice(0, 4)}`,
          labelPreset: preset.id,
          content: preset.defaultContent,
          x: preset.defaultX,
          y: preset.defaultY,
          width: 0,
          rotation: 0,
          style: { ...BASE_TEXT_STYLE, ...preset.style } as TextOverlay['style'],
          visible: true,
          locked: false,
          opacity: 1,
        };
        return {
          ...next,
          project: {
            ...state.project,
            textOverlays: [...state.project.textOverlays, overlay],
            updatedAt: Date.now(),
          },
        };
      });
      return id;
    },

    updateTextOverlay: (id, patch) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            textOverlays: state.project.textOverlays.map((o) =>
              o.id === id
                ? {
                    ...o,
                    ...patch,
                    style: patch.style ? { ...o.style, ...patch.style } : o.style,
                  }
                : o,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    removeTextOverlay: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            textOverlays: state.project.textOverlays.filter((o) => o.id !== id),
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateExportConfig: (patch) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            exportConfig: { ...state.project.exportConfig, ...patch },
            updatedAt: Date.now(),
          },
        };
      });
    },

    beginTransaction: () => {
      set((state) => {
        if (state.transactionActive) return state;
        const snap = snapshot(state);
        return { ...snap, transactionActive: true };
      });
    },

    endTransaction: () => {
      set({ transactionActive: false });
      scheduleSave();
    },

    undo: () => {
      const { project, undoStack, transactionActive } = get();
      if (!project || undoStack.length === 0 || transactionActive) return;
      const prev = undoStack[undoStack.length - 1]!;
      set({
        project: clone(prev),
        undoStack: undoStack.slice(0, -1),
        redoStack: [...get().redoStack, clone(project)],
      });
    },

    redo: () => {
      const { project, redoStack, transactionActive } = get();
      if (!project || redoStack.length === 0 || transactionActive) return;
      const next = redoStack[redoStack.length - 1]!;
      set({
        project: clone(next),
        redoStack: redoStack.slice(0, -1),
        undoStack: [...get().undoStack, clone(project)],
      });
    },

    canUndo: () => !get().transactionActive && get().undoStack.length > 0,
    canRedo: () => !get().transactionActive && get().redoStack.length > 0,

    setProject: (project) => {
      set({ project: migrateProject(project), undoStack: [], redoStack: [] });
    },

    loadFromStorage: async () => {
      const saved = await loadProject();
      if (saved) {
        set({ project: migrateProject(saved), undoStack: [], redoStack: [] });
        return true;
      }
      return false;
    },

    exportToFile: () => {
      const { project } = get();
      if (!project) return;
      exportProjectFile(project);
    },

    importFromFile: async (file: File) => {
      const project = await parseProjectFile(file);
      set({ project: migrateProject(project), undoStack: [], redoStack: [] });
    },

    resetProject: async () => {
      const { project } = get();
      if (project) {
        await deleteProjectById(project.id);
      }
      set({ project: null, undoStack: [], redoStack: [] });
      await get().loadProjectList();
    },

    loadProjectList: async () => {
      const metas = await listProjectMetas();
      metas.sort((a, b) => b.updatedAt - a.updatedAt);
      set({ projectList: metas });
    },

    switchProject: async (id) => {
      const project = await loadProjectById(id);
      if (project) {
        set({ project: migrateProject(project), undoStack: [], redoStack: [] });
      }
      await get().loadProjectList();
    },

    deleteProject: async (id) => {
      await deleteProjectById(id);
      const { project } = get();
      if (project && project.id === id) {
        set({ project: null, undoStack: [], redoStack: [] });
      }
      await get().loadProjectList();
    },

    renameProject: async (id, name) => {
      const project = await loadProjectById(id);
      if (project) {
        project.name = name;
        project.updatedAt = Date.now();
        await saveProjectById(id, project);
        // const { project: currentProject } = get();
        // if (currentProject && currentProject.id === id) {
        //   set({ project: { ...currentProject, name, updatedAt: Date.now() } });
        // }
      }
      await get().loadProjectList();
    },

    toggleLayerVisibility: (layerId: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, visible: !item.visible } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, visible: !overlay.visible } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    toggleLayerLock: (layerId: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, locked: !item.locked } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, locked: !overlay.locked } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateLayerOpacity: (layerId: string, opacity: number) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, opacity } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, opacity } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    renameLayer: (layerId: string, name: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, name } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, name } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    moveLayerToGroup: (layerId: string, groupId: string | undefined) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, groupId } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, groupId } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    updateLayer: (layerId: string, update: import('@/types/layer').LayerUpdate) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.id === layerId ? { ...item, ...update } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.id === layerId ? { ...overlay, ...update } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    createGroup: (name: string): string => {
      const newGroupId = generateId();
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const maxZ = Math.max(0,
          ...state.project.groups.filter((g) => !g.groupId).map((g) => g.zIndex),
          ...state.project.freePlacementItems.filter((l) => !l.groupId).map((l) => l.zIndex),
          ...state.project.textOverlays.filter((l) => !l.groupId).map((l) => l.zIndex),
        );
        const newGroup: import('@/types/layer').LayerGroup = {
          id: newGroupId,
          name,
          expanded: true,
          visible: true,
          locked: false,
          layerType: 'group',
          opacity: 1,
          zIndex: maxZ + 1,
        };
        return {
          ...next,
          project: {
            ...state.project,
            groups: [...state.project.groups, newGroup],
            updatedAt: Date.now(),
          },
        };
      });
      return newGroupId;
    },

    deleteGroup: (groupId: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const newItems = state.project.freePlacementItems.map((item) =>
          item.groupId === groupId ? { ...item, groupId: undefined } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.groupId === groupId ? { ...overlay, groupId: undefined } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            groups: state.project.groups.filter((g) => g.id !== groupId),
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    toggleGroupExpanded: (groupId: string) => {
      set((state) => {
        if (!state.project) return state;
        return {
          ...state,
          project: {
            ...state.project,
            groups: state.project.groups.map((g) =>
              g.id === groupId ? { ...g, expanded: !g.expanded } : g,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    toggleGroupVisibility: (groupId: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const group = state.project.groups.find((g) => g.id === groupId);
        if (!group) return state;
        const newVisible = !group.visible;
        const newItems = state.project.freePlacementItems.map((item) =>
          item.groupId === groupId ? { ...item, visible: newVisible } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.groupId === groupId ? { ...overlay, visible: newVisible } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            groups: state.project.groups.map((g) =>
              g.id === groupId ? { ...g, visible: newVisible } : g,
            ),
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    toggleGroupLock: (groupId: string) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const group = state.project.groups.find((g) => g.id === groupId);
        if (!group) return state;
        const newLocked = !group.locked;
        const newItems = state.project.freePlacementItems.map((item) =>
          item.groupId === groupId ? { ...item, locked: newLocked } : item,
        );
        const newOverlays = state.project.textOverlays.map((overlay) =>
          overlay.groupId === groupId ? { ...overlay, locked: newLocked } : overlay,
        );
        return {
          ...next,
          project: {
            ...state.project,
            groups: state.project.groups.map((g) =>
              g.id === groupId ? { ...g, locked: newLocked } : g,
            ),
            freePlacementItems: newItems,
            textOverlays: newOverlays,
            updatedAt: Date.now(),
          },
        };
      });
    },

    reorderGroups: (orderedIds: string[]) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const byId = new Map(state.project.groups.map((g) => [g.id, g]));
        const reordered = orderedIds
          .map((id) => byId.get(id))
          .filter((v): v is import('@/types/layer').LayerGroup => v !== undefined);
        return {
          ...next,
          project: { ...state.project, groups: reordered, updatedAt: Date.now() },
        };
      });
    },

    updateGroupParent: (groupId: string, parentGroupId: string | undefined) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...state.project,
            groups: state.project.groups.map((g) =>
              g.id === groupId ? { ...g, groupId: parentGroupId } : g,
            ),
            updatedAt: Date.now(),
          },
        };
      });
    },

    moveLayerOrGroup: (
      sourceId: string,
      sourceType: 'layer' | 'group',
      targetId: string,
      targetType: 'layer' | 'group',
      position: 'before' | 'inside' | 'after',
    ) => {
      set((state) => {
        if (!state.project) return state;
        const p = state.project;
        const next = pushUndo(state);

        // Find any node (group, photo, or text) by id — all share { id, zIndex, groupId }
        const findNode = (id: string) =>
          p.groups.find((g) => g.id === id) ??
          p.freePlacementItems.find((l) => l.id === id) ??
          p.textOverlays.find((l) => l.id === id);

        // Cycle check: is groupId a descendant of possibleAncestorId (or itself)?
        const isDescendantGroup = (groupId: string, possibleAncestorId: string): boolean => {
          if (groupId === possibleAncestorId) return true;
          const group = p.groups.find((g) => g.id === groupId);
          if (!group || !group.groupId) return false;
          return isDescendantGroup(group.groupId, possibleAncestorId);
        };

        // Get ALL children (groups + photos + text) at a level, sorted by zIndex asc
        const getChildren = (parentGroupId: string | undefined) =>
          [
            ...p.groups.filter((g) => g.groupId === parentGroupId),
            ...p.freePlacementItems.filter((l) => l.groupId === parentGroupId),
            ...p.textOverlays.filter((l) => l.groupId === parentGroupId),
          ].sort((a, b) => a.zIndex - b.zIndex);

        // Apply zIndex + groupId updates to all three arrays
        const applyUpdates = (updates: Map<string, { zIndex: number; groupId: string | undefined }>) => {
          const newGroups = p.groups.map((g) => {
            const u = updates.get(g.id);
            return u ? { ...g, zIndex: u.zIndex, groupId: u.groupId } : g;
          });
          const newItems = p.freePlacementItems.map((i) => {
            const u = updates.get(i.id);
            return u ? { ...i, zIndex: u.zIndex, groupId: u.groupId } : i;
          });
          const newOverlays = p.textOverlays.map((o) => {
            const u = updates.get(o.id);
            return u ? { ...o, zIndex: u.zIndex, groupId: u.groupId } : o;
          });
          return { ...p, groups: newGroups, freePlacementItems: newItems, textOverlays: newOverlays, updatedAt: Date.now() };
        };

        const sourceNode = findNode(sourceId);
        if (!sourceNode) return state;

        // --- 'inside': drop into a group ---
        if (targetType === 'group' && position === 'inside') {
          const targetGroup = p.groups.find((g) => g.id === targetId);
          if (!targetGroup) return state;
          // Cycle check for group sources
          if (sourceType === 'group' && isDescendantGroup(targetId, sourceId)) return state;

          // Normalize ALL children (including source) to 0, 1, 2...
          const children = getChildren(targetId).filter((c) => c.id !== sourceId);
          children.push(sourceNode);
          const updates = new Map<string, { zIndex: number; groupId: string | undefined }>();
          children.forEach((c, zi) => {
            updates.set(c.id, { zIndex: zi, groupId: targetId });
          });
          return { ...next, project: applyUpdates(updates) };
        }

        // --- 'before' / 'after': reorder among all siblings (groups + layers) ---
        const targetNode = findNode(targetId);
        if (!targetNode) return state;

        const targetParentId = targetNode.groupId;

        // Cycle check for group sources
        if (sourceType === 'group' && targetParentId && isDescendantGroup(targetParentId, sourceId)) return state;
        //按 zindex 逆序
        const siblings = getChildren(targetParentId).filter((s) => s.id !== sourceId);
        // const siblingsCopy = siblings.map((s) => ({ name: s.name, zIndex: s.zIndex, groupId: s.groupId }));

        const targetIndex = siblings.findIndex((s) => s.id === targetId);
        if (targetIndex < 0) return state;
        //siblings是逆序，所以插入位置需要反向
        const insertIndex = position === 'before' ? targetIndex+ 1 : targetIndex ;
        siblings.splice(insertIndex, 0, sourceNode);

        const updates = new Map<string, { zIndex: number; groupId: string | undefined }>();
        siblings.forEach((s, zi) => {
          updates.set(s.id, { zIndex: zi, groupId: targetParentId });
        });
        // const siblingsAfter =  siblings.map((s) => ({ name: s.name, zIndex: s.zIndex, groupId: s.groupId }))
        // console.log({
        //   siblingsCopy, targetIndex, insertIndex,
        //   siblingsAfter,
        //   sourceId, targetId, targetParentId, position
        // })
        return { ...next, project: applyUpdates(updates) };
      });
    },
  })),
);

// Auto-save to IndexedDB on project change
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  const project = useProjectStore.getState().project;
  if (!project) return;
  useProjectStore.setState({ saveStatus: 'unsaved' });
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    useProjectStore.setState({ saveStatus: 'saving' });
    saveProjectById(project.id, project)
      .then(() => useProjectStore.setState({ saveStatus: 'saved' }))
      .catch((err) => {
        console.error(err);
        useProjectStore.setState({ saveStatus: 'unsaved' });
      });
  }, 2000);
}

useProjectStore.subscribe(
  (state) => state.project,
  (project, prev) => {
    if (!project || project === prev) return;
    // Skip during an active transaction — endTransaction will trigger the save
    if (useProjectStore.getState().transactionActive) return;
    scheduleSave();
  },
);
