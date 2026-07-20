import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  Project,
  ProjectMode,
  Scene,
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
  DEFAULT_BEAUTIFY_PADDING,
  editingCanvasSize,
  projectAutoRatio,
} from '@/types';
import { builtinLayouts } from '@/data/layouts';
import { builtinStyles } from '@/data/styles';
import { builtinLabels, type LabelPreset } from '@/data/labels';
import { generateId } from '@/lib/id';
import { t } from '@/i18n';
import {
  saveProject,
  loadProjectById,
  deleteProjectById,
  listProjectMetas,
  migrateLegacyProject,
  defaultProjectName,
  exportProjectFile,
  parseProjectFile,
  type ProjectMeta,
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
  if (!out.scene) out.scene = 'collage';
  // port 01: projects saved before multi-project management get a default name
  if (!out.name) out.name = defaultProjectName(out.id);
  if (!out.mode) {
    // Heuristic: freeform layout id => freeform mode; else grid
    const layout = builtinLayouts.find((l) => l.id === out.layoutId);
    out.mode = layout?.type === 'freeform' ? 'freeform' : 'grid';
  }
  if (!out.freePlacementItems) out.freePlacementItems = [];
  if (!out.canvasSize) out.canvasSize = { ...DEFAULT_CANVAS_SIZE };
  if (!out.slots) out.slots = [];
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
  // ticket 04: beautify projects saved before padding existed get the default
  if (out.scene === 'beautify' && typeof out.beautifyPadding !== 'number') {
    out.beautifyPadding = DEFAULT_BEAUTIFY_PADDING;
  }
  // port 03: text overlays joined the unified layer stack — legacy overlays
  // (no zIndex) are numbered above all photos, preserving their old
  // always-on-top rendering order.
  if (!out.textOverlays) out.textOverlays = [];
  let z = out.freePlacementItems.reduce((m, i) => Math.max(m, i.zIndex + 1), 0);
  out.textOverlays = out.textOverlays.map((o) =>
    typeof o.zIndex === 'number' ? o : { ...o, zIndex: z++ },
  );
  return out;
}

/** port 03: next zIndex on the unified layer stack (photos + text overlays). */
function nextLayerZ(p: Project): number {
  let max = -1;
  for (const i of p.freePlacementItems) max = Math.max(max, i.zIndex);
  for (const o of p.textOverlays) max = Math.max(max, o.zIndex);
  return max + 1;
}

/**
 * port 03: renumber both collections from a bottom→top id order.
 * Ids missing from `orderedIds` keep their old zIndex (defensive).
 */
function applyLayerOrder(p: Project, orderedIds: string[]): Project {
  const zById = new Map(orderedIds.map((id, zi) => [id, zi]));
  return {
    ...p,
    freePlacementItems: p.freePlacementItems.map((i) =>
      zById.has(i.id) ? { ...i, zIndex: zById.get(i.id)! } : i,
    ),
    textOverlays: p.textOverlays.map((o) =>
      zById.has(o.id) ? { ...o, zIndex: zById.get(o.id)! } : o,
    ),
  };
}

/** Default canvas background for new beautify projects — never start on a blank white board. */
const BEAUTIFY_DEFAULT_BG = 'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #7367f0 100%)';

/**
 * Landing spot for a new free item (ticket 08): start from centered, then
 * cascade diagonally in fixed steps until the spot is not (nearly) on top of
 * an existing item's origin — simple and predictable, no packing heuristics.
 * All units are % of canvas width/height, matching FreePlacementItem.
 */
function findLandingSpot(
  items: readonly FreePlacementItem[],
  width: number,
  height: number,
): { x: number; y: number } {
  const STEP = 6; // % per cascade step
  const TOLERANCE = 4; // % — centers closer than this count as "same spot"
  const maxX = Math.max(0, 100 - width);
  const maxY = Math.max(0, 100 - height);
  const cx = Math.min(Math.max(0, 50 - width / 2), maxX);
  const cy = Math.min(Math.max(0, 50 - height / 2), maxY);
  for (let i = 0; i < 16; i++) {
    // Cascade down-right from center; wrap back toward the top-left corner
    // once we run out of canvas so late arrivals stay fully visible.
    const rawX = cx + STEP * i;
    const rawY = cy + STEP * i;
    const x = rawX > maxX ? Math.max(0, cx - STEP * i) : rawX;
    const y = rawY > maxY ? Math.max(0, cy - STEP * i) : rawY;
    // Compare centers, not origins: a small image dead-center over a large one
    // has a different origin but is still fully swallowed by it.
    const occupied = items.some(
      (it) =>
        Math.abs(it.x + it.width / 2 - (x + width / 2)) < TOLERANCE &&
        Math.abs(it.y + it.height / 2 - (y + height / 2)) < TOLERANCE,
    );
    if (!occupied) return { x, y };
  }
  return { x: cx, y: cy };
}

function createProject(layoutId: string, styleId: string, scene: Scene = 'collage'): Project {
  const layout = builtinLayouts.find((l) => l.id === layoutId);
  if (!layout) throw new Error(`Layout not found: ${layoutId}`);
  const beautify = scene === 'beautify';
  const id = generateId();
  return {
    id,
    name: defaultProjectName(id), // port 01
    scene,
    mode: beautify ? 'free' : layout.type === 'freeform' ? 'freeform' : 'grid',
    layoutId,
    styleId,
    customBackground: beautify ? BEAUTIFY_DEFAULT_BG : null,
    slots: beautify
      ? []
      : layout.slots.map((slot) => ({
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
    // ticket 04: beautify defaults to 'auto' ratio (canvas follows first image); collage unchanged
    exportConfig: beautify
      ? { ...DEFAULT_EXPORT_CONFIG, aspectRatio: 'auto' }
      : { ...DEFAULT_EXPORT_CONFIG },
    beautifyPadding: beautify ? DEFAULT_BEAUTIFY_PADDING : undefined,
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

/* ── Ticket 04: 'auto' ratio + beautify padding helpers ── */

/** Editing canvas size with the 'auto' ratio resolved from the project's first canvas image. */
function projectEditingSize(project: Project): [number, number] {
  return editingCanvasSize(project.exportConfig, projectAutoRatio(project));
}

/**
 * Fit + center the beautify hero image: it spans (100 − 2×padding)% of the
 * limiting canvas axis while preserving the image's own aspect ratio.
 */
function heroLayout(project: Project, item: FreePlacementItem): FreePlacementItem {
  const pad = Math.min(30, Math.max(0, project.beautifyPadding ?? DEFAULT_BEAUTIFY_PADDING));
  const asset = project.photoAssets.find((a) => a.id === item.photoAssetId);
  const aspect = asset && asset.height ? asset.width / asset.height : 1;
  const [editW, editH] = projectEditingSize(project);
  const canvasAspect = editW / editH;
  const max = 100 - 2 * pad;
  // height is % of canvas height → convert via canvasAspect (see addFreeItem)
  let width = max;
  let height = (width * canvasAspect) / aspect;
  if (height > max) {
    height = max;
    width = (height * aspect) / canvasAspect;
  }
  return { ...item, width, height, x: 50 - width / 2, y: 50 - height / 2 };
}

/**
 * Single-image beautify canvas: re-center + re-fit the hero after a padding or
 * ratio change. Multi-image compositions are user-arranged — leave them alone.
 */
function relayoutSingleHero(project: Project): Project {
  if (project.scene !== 'beautify' || project.mode !== 'free') return project;
  if (project.freePlacementItems.length !== 1) return project;
  const hero = heroLayout(project, project.freePlacementItems[0]!);
  return { ...project, freePlacementItems: [hero] };
}

export interface ProjectStore {
  project: Project | null;
  /** port 01: home-page project list (sorted by updatedAt desc). */
  projectList: ProjectMeta[];
  layouts: Layout[];
  styles: StyleTheme[];
  labels: LabelPreset[];
  undoStack: Project[];
  redoStack: Project[];
  transactionActive: boolean;
  /** port 04: auto-save lifecycle, driven by the IndexedDB subscription below. */
  saveStatus: 'saved' | 'saving' | 'unsaved';

  init: (layoutId: string, styleId: string, scene?: Scene) => void;

  setMode: (mode: ProjectMode) => void;
  setLayout: (layoutId: string) => void;
  setStyle: (styleId: string) => void;
  setCustomBackground: (dataUrl: string | null) => void;
  setCanvasSize: (size: CanvasSize) => void;

  addPhotoAsset: (asset: PhotoAsset) => void;
  /** port 04: delete an asset not referenced by any slot or free item (no-op if in use). */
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
  replaceFreeItemWithAsset: (id: string, asset: PhotoAsset) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  /** port 03: reorder the unified layer stack (photos + texts), ids bottom→top. */
  reorderLayers: (orderedIds: string[]) => void;

  addTextOverlay: () => void;
  addLabel: (presetId: string) => string;
  updateTextOverlay: (id: string, patch: Partial<TextOverlay>) => void;
  removeTextOverlay: (id: string) => void;

  updateExportConfig: (patch: Partial<ExportConfig>) => void;
  /** ticket 04: beautify canvas padding, % per side (0–30); relayouts a single hero image. */
  setBeautifyPadding: (pct: number) => void;

  // Undo transaction API
  beginTransaction: () => void;
  endTransaction: () => void;

  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  setProject: (project: Project) => void;
  exportToFile: () => void;
  importFromFile: (file: File) => Promise<void>;

  // port 01: multi-project management
  /** Startup: migrate the legacy single-project key, then load the list. */
  bootstrap: () => Promise<void>;
  loadProjectList: () => Promise<void>;
  /** Open a project from the list into the editor. */
  switchProject: (id: string) => Promise<boolean>;
  /** Delete a stored project (and close it if currently open). */
  deleteProject: (id: string) => Promise<void>;
  /** Rename any project by id; syncs the open editor if it is the same project. */
  renameProject: (id: string, name: string) => Promise<void>;
  /** Rename the project currently open in the editor. */
  renameCurrentProject: (name: string) => void;
  /** Flush-save the open project and return to the home list. */
  closeProject: () => Promise<void>;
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

    init: (layoutId, styleId, scene) => {
      set({ project: createProject(layoutId, styleId, scene), undoStack: [], redoStack: [] });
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
        const prev = state.project;
        if (!prev) return state;
        const next = pushUndo(state);
        let freePlacementItems = prev.freePlacementItems;
        // Beautify: uploaded/dropped photos land on the canvas immediately,
        // in the same set() so one undo removes both asset and placement.
        if (prev.scene === 'beautify' && prev.mode === 'free') {
          const aspect = asset.height ? asset.width / asset.height : 1;
          const isFirst = freePlacementItems.length === 0;
          let item: FreePlacementItem = {
            id: generateId(),
            photoAssetId: asset.id,
            x: 0,
            y: 0,
            width: 30,
            height: 30,
            rotation: 0,
            zIndex: nextLayerZ(prev), // port 03: top of the unified stack
            fillMode: 'cover',
            lockAspectRatio: false,
            adjustment: { ...DEFAULT_ADJUSTMENT },
            borderOverride: null,
            shadowOverride: null,
            cornerRadiusOverride: null,
          };
          // Project as it will look after this add — so 'auto' resolves against
          // the new first image (empty canvas would otherwise fall back to 4:3).
          const projected: Project = {
            ...prev,
            photoAssets: [...prev.photoAssets, asset],
            freePlacementItems: [...freePlacementItems, item],
          };
          if (isFirst) {
            // First image: hero layout — spans (100 − 2×padding)%, centered.
            item = heroLayout(projected, item);
          } else {
            const [editW, editH] = projectEditingSize(projected);
            const canvasAspect = editW / editH;
            const width = 30;
            const height = (width * canvasAspect) / aspect;
            // Later arrivals cascade off-center so they never fully overlap (ticket 08)
            const spot = findLandingSpot(freePlacementItems, width, height);
            item = { ...item, width, height, x: spot.x, y: spot.y };
          }
          freePlacementItems = [...freePlacementItems, item];
        }
        return {
          ...next,
          project: {
            ...prev,
            photoAssets: [...prev.photoAssets, asset],
            freePlacementItems,
            updatedAt: Date.now(),
          },
        };
      });
    },

    // port 04: remove an unused asset from the library. Referenced assets are
    // kept — the panel hides the delete affordance for them, and the store
    // double-checks so a stale click can never orphan a slot or free item.
    deletePhotoAsset: (id) => {
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const inUse =
          prev.freePlacementItems.some((i) => i.photoAssetId === id) ||
          prev.slots.some((s) => s.photoAssetId === id);
        if (inUse) return state;
        if (!prev.photoAssets.some((a) => a.id === id)) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: {
            ...prev,
            photoAssets: prev.photoAssets.filter((a) => a.id !== id),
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
        const [editW, editH] = projectEditingSize(prev);
        const canvasAspect = editW / editH;
        const height = (width * canvasAspect) / aspect;
        // No explicit drop point (e.g. panel click-add): cascade off existing
        // items instead of stacking everything dead-center (ticket 08).
        const spot = at ?? findLandingSpot(prev.freePlacementItems, width, height);
        const x = spot.x;
        const y = spot.y;
        const item: FreePlacementItem = {
          id,
          photoAssetId: assetId,
          x,
          y,
          width,
          height,
          rotation: 0,
          zIndex: nextLayerZ(prev), // port 03: top of the unified stack
          fillMode: 'cover',
          lockAspectRatio: false,
          adjustment: { ...DEFAULT_ADJUSTMENT },
          borderOverride: null,
          shadowOverride: null,
          cornerRadiusOverride: null,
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
        const [editW, editH] = projectEditingSize(prev);
        const canvasAspect = editW / editH;

        // Random x/y keeps the item inside a 5%–95% safe area; rotation ±15°.
        const randomPose = (width: number, height: number) => ({
          x: 5 + Math.random() * Math.max(0, 90 - width),
          y: 5 + Math.random() * Math.max(0, 90 - height),
          rotation: Math.round(-15 + Math.random() * 30),
        });

        // port 04: canvas already has free items → only re-roll their position
        // and rotation, keeping ids/sizes/effects so selection and undo history
        // stay coherent. Empty canvas → build fresh items from the library.
        let items: FreePlacementItem[];
        if (prev.freePlacementItems.length > 0) {
          items = prev.freePlacementItems.map((item) => ({
            ...item,
            ...randomPose(item.width, item.height),
          }));
        } else {
          items = prev.photoAssets.map((asset, i) => {
            const aspect = asset.height ? asset.width / asset.height : 1;
            const width = 25 + Math.random() * 10;
            // Preserve image aspect: height % = width % × (canvasW/canvasH) / imageAspect
            const height = (width * canvasAspect) / aspect;
            return {
              id: generateId(),
              photoAssetId: asset.id,
              width,
              height,
              ...randomPose(width, height),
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
            } satisfies FreePlacementItem;
          });
        }
        return {
          ...next,
          project: {
            ...prev,
            mode: 'free',
            freePlacementItems: items,
            // port 03: photos take z 0..n-1 — renumber texts above so the
            // unified stack stays collision-free (texts keep old on-top look).
            textOverlays: prev.textOverlays.map((o, ti) => ({
              ...o,
              zIndex: items.length + ti,
            })),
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
        let project: Project = {
          ...state.project,
          freePlacementItems: state.project.freePlacementItems.map((i) =>
            i.id === id
              ? { ...i, photoAssetId: assetId, adjustment: { ...DEFAULT_ADJUSTMENT } }
              : i,
          ),
          updatedAt: Date.now(),
        };
        // ticket 04: single-image beautify — 'auto' canvas ratio follows the new
        // image (derived at render), so re-fit + re-center the hero to match.
        project = relayoutSingleHero(project);
        return { ...next, project };
      });
    },

    // Ticket 02: replace a canvas image with a freshly loaded file in ONE undo step
    // (asset registration + swap). Per-image effect overrides (border/shadow/corner
    // radius) are untouched so a same-style batch keeps its look; adjustment
    // (pan/zoom/color) resets because it is tied to the old image's pixels.
    replaceFreeItemWithAsset: (id, asset) => {
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const next = pushUndo(state);
        let project: Project = {
          ...prev,
          photoAssets: [...prev.photoAssets, asset],
          freePlacementItems: prev.freePlacementItems.map((i) =>
            i.id === id
              ? { ...i, photoAssetId: asset.id, adjustment: { ...DEFAULT_ADJUSTMENT } }
              : i,
          ),
          updatedAt: Date.now(),
        };
        // ticket 04: 'auto' ratio follows the new image — re-fit the hero, same as replaceFreeItemPhoto.
        project = relayoutSingleHero(project);
        return { ...next, project };
      });
    },

    // port 03: forward/backward step over the unified stack — a photo can move
    // above/below a text overlay, not just its photo neighbours.
    bringForward: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const layers = [...state.project.freePlacementItems, ...state.project.textOverlays]
          .sort((a, b) => a.zIndex - b.zIndex);
        const idx = layers.findIndex((l) => l.id === id);
        if (idx < 0 || idx === layers.length - 1) return { ...next, project: state.project };
        const order = layers.map((l) => l.id);
        [order[idx], order[idx + 1]] = [order[idx + 1]!, order[idx]!];
        return {
          ...next,
          project: { ...applyLayerOrder(state.project, order), updatedAt: Date.now() },
        };
      });
    },

    sendBackward: (id) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const layers = [...state.project.freePlacementItems, ...state.project.textOverlays]
          .sort((a, b) => a.zIndex - b.zIndex);
        const idx = layers.findIndex((l) => l.id === id);
        if (idx <= 0) return { ...next, project: state.project };
        const order = layers.map((l) => l.id);
        [order[idx], order[idx - 1]] = [order[idx - 1]!, order[idx]!];
        return {
          ...next,
          project: { ...applyLayerOrder(state.project, order), updatedAt: Date.now() },
        };
      });
    },

    reorderLayers: (orderedIds) => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        return {
          ...next,
          project: { ...applyLayerOrder(state.project, orderedIds), updatedAt: Date.now() },
        };
      });
    },

    addTextOverlay: () => {
      set((state) => {
        if (!state.project) return state;
        const next = pushUndo(state);
        const overlay: TextOverlay = {
          id: generateId(),
          type: 'text',
          content: t('defaultText'),
          x: 50,
          y: 50,
          width: 0,
          rotation: 0,
          zIndex: nextLayerZ(state.project), // port 03
          style: { ...BASE_TEXT_STYLE },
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
        const overlay: TextOverlay = {
          id,
          type: 'label',
          labelPreset: preset.id,
          content: preset.defaultContent,
          x: preset.defaultX,
          y: preset.defaultY,
          width: 0,
          rotation: 0,
          zIndex: nextLayerZ(state.project), // port 03
          style: { ...BASE_TEXT_STYLE, ...preset.style } as TextOverlay['style'],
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
        let project: Project = {
          ...state.project,
          exportConfig: { ...state.project.exportConfig, ...patch },
          updatedAt: Date.now(),
        };
        // ticket 04: ratio switch reshapes the canvas — keep the single beautify
        // hero centered with sane bounds instead of leaving stale percentages.
        if ('aspectRatio' in patch || 'customRatio' in patch) {
          project = relayoutSingleHero(project);
        }
        return { ...next, project };
      });
    },

    setBeautifyPadding: (pct) => {
      set((state) => {
        const prev = state.project;
        if (!prev) return state;
        const clamped = Math.min(30, Math.max(0, Math.round(pct)));
        if (prev.beautifyPadding === clamped) return state;
        // Slider drags wrap this in beginTransaction/endTransaction → one undo step.
        const next = pushUndo(state);
        const project = relayoutSingleHero({
          ...prev,
          beautifyPadding: clamped,
          updatedAt: Date.now(),
        });
        return { ...next, project };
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

    exportToFile: () => {
      const { project } = get();
      if (!project) return;
      exportProjectFile(project);
    },

    importFromFile: async (file: File) => {
      const project = await parseProjectFile(file);
      set({ project: migrateProject(project), undoStack: [], redoStack: [] });
    },

    // port 01: multi-project management ------------------------------------

    bootstrap: async () => {
      await migrateLegacyProject();
      await get().loadProjectList();
    },

    loadProjectList: async () => {
      const metas = await listProjectMetas();
      metas.sort((a, b) => b.updatedAt - a.updatedAt);
      set({ projectList: metas });
    },

    switchProject: async (id) => {
      const saved = await loadProjectById(id);
      if (!saved) return false;
      set({ project: migrateProject(saved), undoStack: [], redoStack: [] });
      return true;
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
      const trimmed = name.trim();
      if (!trimmed) return;
      const { project } = get();
      if (project && project.id === id) {
        // Open project: rename in memory; autosave persists + refreshes the index.
        get().renameCurrentProject(trimmed);
      } else {
        const saved = await loadProjectById(id);
        if (saved) {
          saved.name = trimmed;
          saved.updatedAt = Date.now();
          await saveProject(saved);
        }
      }
      await get().loadProjectList();
    },

    renameCurrentProject: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      set((state) => {
        const prev = state.project;
        if (!prev || prev.name === trimmed) return state;
        // Not undoable (matches remote): renaming is metadata, not canvas work.
        return { ...state, project: { ...prev, name: trimmed, updatedAt: Date.now() } };
      });
    },

    closeProject: async () => {
      const { project } = get();
      if (project) await saveProject(project); // flush ahead of the debounced autosave
      set({ project: null, undoStack: [], redoStack: [] });
      await get().loadProjectList();
    },
  })),
);

// Auto-save to IndexedDB on project change.
// port 04: expose the save lifecycle as store.saveStatus so the toolbar can
// show it — 'unsaved' while the 500ms debounce is pending, 'saving' during the
// IndexedDB write, 'saved' once it lands (back to 'unsaved' on write failure).
let saveTimer: ReturnType<typeof setTimeout> | null = null;
useProjectStore.subscribe(
  (state) => state.project,
  (project, prevProject) => {
    if (!project || project === prevProject) return;
    useProjectStore.setState({ saveStatus: 'unsaved' });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      useProjectStore.setState({ saveStatus: 'saving' });
      saveProject(project)
        .then(() => {
          // A newer edit may have re-armed the debounce meanwhile — don't
          // overwrite its 'unsaved' with a stale 'saved'.
          if (useProjectStore.getState().project === project) {
            useProjectStore.setState({ saveStatus: 'saved' });
          }
        })
        .catch((err) => {
          console.error(err);
          useProjectStore.setState({ saveStatus: 'unsaved' });
        });
    }, 500);
  },
);
