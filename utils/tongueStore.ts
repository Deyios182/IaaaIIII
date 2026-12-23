/**
 * utils/tongueStore.ts
 * Almacena paquetes/modelos 3D de lengua (.zip, .pmx, .glb, etc.) en IndexedDB
 * y permite seleccionar cuál lengua usar en AvatarViewer3D.
 */

import { extractArchive } from './archiveExtractor';

const DB_NAME = 'nova_tongue_db';
const STORE_NAME = 'tongues';
const SELECTED_KEY = 'nova_selected_tongue_id';

export interface TongueEntry {
  id: string;
  name: string;
  fileName: string;
  entryPath?: string;
  blob: Blob;
  createdAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listTongues(): Promise<TongueEntry[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as TongueEntry[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function saveTongueFile(file: File): Promise<TongueEntry> {
  const db = await openDB();
  const isArchive = /\.(zip|rar|7z|tar|tar\.gz|tar\.bz2|zipmod)$/i.test(file.name);
  const entries: TongueEntry[] = [];

  if (isArchive) {
    try {
      const buf = await file.arrayBuffer();
      const extracted = await extractArchive(buf, file.name);
      const modelKeys = Array.from(extracted.fileMap.keys()).filter(k =>
        /\.(pmx|pmd|glb|gltf)$/i.test(k)
      );
      for (const key of modelKeys) {
        const baseName = key.split('/').pop() || key;
        entries.push({
          id: `tongue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: baseName.replace(/\.(pmx|pmd|glb|gltf)$/i, ''),
          fileName: file.name,
          entryPath: key,
          blob: file,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      console.warn('⚠️ [TongueStore] No se pudo inspeccionar el archivo comprimido, guardando como entrada única:', err);
    }
  }

  if (entries.length === 0) {
    entries.push({
      id: `tongue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: file.name.replace(/\.(zip|rar|7z|pmx|pmd|glb|gltf)$/i, ''),
      fileName: file.name,
      blob: file,
      createdAt: Date.now(),
    });
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  setSelectedTongueId(entries[0].id);
  return entries[0];
}

export async function deleteTongue(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (getSelectedTongueId() === id) {
    setSelectedTongueId(null);
  }
}

export function getSelectedTongueId(): string | null {
  return localStorage.getItem(SELECTED_KEY);
}

export function setSelectedTongueId(id: string | null): void {
  if (id) {
    localStorage.setItem(SELECTED_KEY, id);
  } else {
    localStorage.removeItem(SELECTED_KEY);
  }
  window.dispatchEvent(new CustomEvent('nova-tongue-changed', { detail: { id } }));
}

export async function getSelectedTongue(): Promise<{ url: string; entryPath?: string } | null> {
  const id = getSelectedTongueId();
  if (!id) return null;
  const list = await listTongues();
  const found = list.find(t => t.id === id);
  if (!found) return null;
  const url = URL.createObjectURL(found.blob);
  return { url: `${url}#${encodeURIComponent(found.fileName)}`, entryPath: found.entryPath };
}
