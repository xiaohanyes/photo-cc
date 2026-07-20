import type { Project, ProjectMode, Scene } from '@/types';
import { t } from '@/i18n';

const DB_NAME = 'photo-cc';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
/** port 01: 多项目并存 — 每个项目存于 `project:<id>`，另有一条索引记录驱动首页列表。 */
const INDEX_KEY = '__project_index__';
const PROJECT_PREFIX = 'project:';
/** 旧单项目存储 key，启动时一次性迁移到 `project:<id>`。 */
const LEGACY_KEY = 'current';
const PCC_EXTENSION = '.pcc';

/** Lightweight card data for the home project list — no photo payloads. */
export interface ProjectMeta {
  id: string;
  name: string;
  scene: Scene;
  mode: ProjectMode;
  layoutId: string;
  styleId: string;
  /** CSS background string for the card preview (color/gradient only — dataURLs are skipped to keep the index small). */
  preview: string | null;
  createdAt: number;
  updatedAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function projectKey(id: string): string {
  return `${PROJECT_PREFIX}${id}`;
}

/** Default name for unnamed (legacy / imported) projects, in the current UI language. */
export function defaultProjectName(id: string): string {
  return `${t('project')} ${id.slice(0, 8)}`;
}

function toMeta(project: Project): ProjectMeta {
  const custom = project.customBackground;
  return {
    id: project.id,
    name: project.name || defaultProjectName(project.id),
    scene: project.scene ?? 'collage',
    mode: project.mode,
    layoutId: project.layoutId,
    styleId: project.styleId,
    preview: custom && !custom.startsWith('data:') ? custom : null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

function getIndex(tx: IDBTransaction): Promise<ProjectMeta[]> {
  return new Promise((resolve, reject) => {
    const request = tx.objectStore(STORE_NAME).get(INDEX_KEY);
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

async function upsertIndex(tx: IDBTransaction, project: Project): Promise<void> {
  const index = await getIndex(tx);
  const meta = toMeta(project);
  const i = index.findIndex((m) => m.id === project.id);
  if (i >= 0) index[i] = meta;
  else index.push(meta);
  tx.objectStore(STORE_NAME).put(index, INDEX_KEY);
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Save a project under its own key and refresh its index entry (same transaction). */
export async function saveProject(project: Project): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put(structuredClone(project), projectKey(project.id));
  await upsertIndex(tx, project);
  return txDone(tx);
}

export async function loadProjectById(id: string): Promise<Project | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(projectKey(id));
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteProjectById(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.delete(projectKey(id));
  const index = await getIndex(tx);
  store.put(index.filter((m) => m.id !== id), INDEX_KEY);
  return txDone(tx);
}

export async function listProjectMetas(): Promise<ProjectMeta[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(INDEX_KEY);
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

/**
 * One-time migration from the legacy single-project key: moves the project to
 * `project:<id>`, registers it in the index, then removes the old key. The
 * user's existing project must survive intact — it just becomes a list entry.
 */
export async function migrateLegacyProject(): Promise<Project | null> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  const legacy = await new Promise<Project | null>((resolve, reject) => {
    const request = store.get(LEGACY_KEY);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
  if (!legacy) return null;
  if (!legacy.name) legacy.name = defaultProjectName(legacy.id);
  store.put(structuredClone(legacy), projectKey(legacy.id));
  await upsertIndex(tx, legacy);
  store.delete(LEGACY_KEY);
  await txDone(tx);
  return legacy;
}

export function exportProjectFile(project: Project): void {
  const clone = structuredClone(project);
  const json = JSON.stringify(clone);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `photo-cc-${project.id.slice(0, 8)}${PCC_EXTENSION}`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseProjectFile(file: File): Promise<Project> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const project = JSON.parse(reader.result as string) as Project;
        if (!project.id || !project.layoutId || !project.styleId) {
          throw new Error('Invalid project file');
        }
        resolve(project);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
