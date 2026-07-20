import type { Project } from '@/types';

const DB_NAME = 'photo-cc';
const DB_VERSION = 2;
const STORE_NAME = 'projects';
const PROJECT_INDEX_KEY = '__project_index__';
const PROJECT_PREFIX = 'project:';
const PROJECT_CURRENT = 'current';
const PCC_EXTENSION = '.pcc';

export interface ProjectMeta {
  id: string;
  name: string;
  mode: Project['mode'];
  layoutId: string;
  styleId: string;
  createdAt: number;
  updatedAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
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

export async function saveProjectById(id: string, project: Project): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.put(structuredClone(project), projectKey(id));
  await updateProjectIndex(tx, project);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadProjectById(id: string): Promise<Project | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(projectKey(id));
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteProjectById(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.delete(projectKey(id));
  await removeFromProjectIndex(tx, id);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getProjectIndex(tx: IDBTransaction): Promise<ProjectMeta[]> {
  const store = tx.objectStore(STORE_NAME);
  return new Promise((resolve, reject) => {
    const request = store.get(PROJECT_INDEX_KEY);
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

async function updateProjectIndex(tx: IDBTransaction, project: Project): Promise<void> {
  const store = tx.objectStore(STORE_NAME);
  const index = await getProjectIndex(tx);
  const meta: ProjectMeta = {
    id: project.id,
    name: project.name || `项目 ${project.id.slice(0, 8)}`,
    mode: project.mode,
    layoutId: project.layoutId,
    styleId: project.styleId,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
  const existingIndex = index.findIndex((m) => m.id === project.id);
  if (existingIndex >= 0) {
    index[existingIndex] = meta;
  } else {
    index.push(meta);
  }
  store.put(index, PROJECT_INDEX_KEY);
}

async function removeFromProjectIndex(tx: IDBTransaction, id: string): Promise<void> {
  const store = tx.objectStore(STORE_NAME);
  const index = await getProjectIndex(tx);
  const filtered = index.filter((m) => m.id !== id);
  store.put(filtered, PROJECT_INDEX_KEY);
}

export async function listProjectMetas(): Promise<ProjectMeta[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(PROJECT_INDEX_KEY);
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function migrateLegacyProject(): Promise<Project | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(PROJECT_CURRENT);
    request.onsuccess = async () => {
      const legacy = request.result;
      if (legacy) {
        const project = legacy as Project;
        if (!project.name) {
          project.name = `项目 ${project.id.slice(0, 8)}`;
        }
        store.put(structuredClone(project), projectKey(project.id));
        await updateProjectIndex(tx, project);
        store.delete(PROJECT_CURRENT);
        resolve(project);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveProject(project: Project): Promise<void> {
  return saveProjectById(project.id, project);
}

export async function loadProject(): Promise<Project | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(PROJECT_CURRENT);
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteProject(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  store.delete(PROJECT_CURRENT);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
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
