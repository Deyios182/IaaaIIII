/**
 * Model Store v2 — Sistema de Fichas de Personaje (AvatarProfile)
 * Almacén persistente en IndexedDB para modelos 3D del usuario.
 */

const DB_NAME = 'NovaModelDB';
const STORE_NAME = 'activeModel';
const CURRENT_KEY = 'current_user_model';
const LIBRARY_PREFIX = 'model_lib_';
const PROFILES_KEY = 'nova_avatar_profiles';
const NICKNAMES_KEY_LEGACY = 'nova_avatar_nicknames';

export interface AvatarProfile {
  displayName?: string;
  shortDesc?: string;
  lore?: string;
  personality?: string;
  visualDesc?: string;
  origin?: string;
  tags?: string;
  voiceHint?: string;
  greeting?: string;
}

export interface SavedModelInfo {
  fileName: string;
  fileSize: number;
  fileType: string;
  savedAt: number;
  profile?: AvatarProfile;
}

function loadProfiles(): Record<string, AvatarProfile> {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) return JSON.parse(raw);
    const legacyRaw = localStorage.getItem(NICKNAMES_KEY_LEGACY);
    if (legacyRaw) {
      const legacyNicknames: Record<string, string> = JSON.parse(legacyRaw);
      const migrated: Record<string, AvatarProfile> = {};
      for (const [fileName, displayName] of Object.entries(legacyNicknames)) {
        migrated[fileName] = { displayName };
      }
      localStorage.setItem(PROFILES_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return {};
  } catch { return {}; }
}

function saveProfiles(map: Record<string, AvatarProfile>): void {
  try { localStorage.setItem(PROFILES_KEY, JSON.stringify(map)); } catch {}
}

export function getAvatarProfile(fileName: string): AvatarProfile {
  return loadProfiles()[fileName] || {};
}

export function setAvatarProfile(fileName: string, profile: Partial<AvatarProfile>): void {
  const map = loadProfiles();
  const merged = { ...(map[fileName] || {}), ...profile };
  (Object.keys(merged) as (keyof AvatarProfile)[]).forEach(k => { if (!merged[k]) delete merged[k]; });
  if (Object.keys(merged).length > 0) { map[fileName] = merged; } else { delete map[fileName]; }
  saveProfiles(map);
}

export function getAllAvatarProfiles(): Record<string, AvatarProfile> { return loadProfiles(); }

export function getAllAvatarNicknames(): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [fn, p] of Object.entries(loadProfiles())) { if (p.displayName) result[fn] = p.displayName; }
  return result;
}

export function getAvatarNickname(fileName: string): string {
  return getAvatarProfile(fileName).displayName || fileName;
}

export function setAvatarNickname(fileName: string, displayName: string): void {
  setAvatarProfile(fileName, { displayName: displayName.trim() || undefined });
}

export function buildAvatarContextBlock(fileName: string): string {
  const p = getAvatarProfile(fileName);
  if (!Object.keys(p).some(k => !!(p as any)[k])) return '';
  const lines = ['━━━ SKIN ACTIVA — FICHA DEL PERSONAJE ━━━'];
  if (p.displayName) lines.push(`🏷️  Nombre: ${p.displayName}`);
  if (p.origin)      lines.push(`🎮  Origen: ${p.origin}`);
  if (p.shortDesc)   lines.push(`📝  Descripción: ${p.shortDesc}`);
  if (p.visualDesc)  lines.push(`🎨  Apariencia: ${p.visualDesc}`);
  if (p.personality) lines.push(`💬  Personalidad:\n    ${p.personality}`);
  if (p.lore)        lines.push(`📖  Lore: ${p.lore}`);
  if (p.tags)        lines.push(`🔖  Tags: ${p.tags}`);
  if (p.voiceHint)   lines.push(`🎙️  Voz sugerida: ${p.voiceHint}`);
  if (p.greeting)    lines.push(`👋  Frase de activación: "${p.greeting}"`);
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  return lines.join('\n');
}

interface StoredModelRecord extends SavedModelInfo { data: Blob; }
let activeBlobUrl: string | null = null;
let activeFileName: string | null = null;
type ModelChangeListener = (info: SavedModelInfo | null) => void;
const listeners: Set<ModelChangeListener> = new Set();

function notify(info: SavedModelInfo | null) {
  listeners.forEach(fn => { try { fn(info); } catch (e) { console.error(e); } });
}

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
  });
}

function enrichWithProfile(info: { fileName: string; fileSize: number; fileType: string; savedAt: number }): SavedModelInfo {
  const profile = getAvatarProfile(info.fileName);
  const hasProfile = Object.keys(profile).some(k => !!(profile as any)[k]);
  return { ...info, profile: hasProfile ? profile : undefined };
}

export const modelStore = {
  async saveModel(file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'pmx';
    const record: StoredModelRecord = { data: file, fileName: file.name, fileSize: file.size, fileType: ext, savedAt: Date.now() };
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      await new Promise<void>((resolve, reject) => {
        const req1 = store.put(record, CURRENT_KEY);
        const req2 = store.put(record, `${LIBRARY_PREFIX}${file.name}`);
        req1.onerror = () => reject(req1.error);
        req2.onerror = () => reject(req2.error);
        tx.oncomplete = () => resolve();
      });
      if (activeBlobUrl && activeBlobUrl.startsWith('blob:')) URL.revokeObjectURL(activeBlobUrl.split('#')[0]);
      const rawBlobUrl = URL.createObjectURL(file);
      activeBlobUrl = `${rawBlobUrl}#${encodeURIComponent(file.name)}`;
      notify(enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt }));
      return activeBlobUrl;
    } catch (err) {
      console.error('❌ Error guardando modelo en IndexedDB:', err);
      if (activeBlobUrl && activeBlobUrl.startsWith('blob:')) URL.revokeObjectURL(activeBlobUrl.split('#')[0]);
      const rawBlobUrl = URL.createObjectURL(file);
      activeBlobUrl = `${rawBlobUrl}#${encodeURIComponent(file.name)}`;
      return activeBlobUrl;
    }
  },

  async loadModel(): Promise<{ url: string; info: SavedModelInfo } | null> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const record = await new Promise<StoredModelRecord | undefined>((resolve, reject) => {
        const req = store.get(CURRENT_KEY);
        req.onsuccess = () => resolve(req.result as StoredModelRecord | undefined);
        req.onerror = () => reject(req.error);
      });
      if (!record || !record.data) return null;
      if (activeBlobUrl && activeFileName === record.fileName) {
        return { url: activeBlobUrl, info: enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt }) };
      }
      if (activeBlobUrl && activeBlobUrl.startsWith('blob:')) URL.revokeObjectURL(activeBlobUrl.split('#')[0]);
      const rawBlobUrl = URL.createObjectURL(record.data);
      activeBlobUrl = `${rawBlobUrl}#${encodeURIComponent(record.fileName)}`;
      activeFileName = record.fileName;
      const info = enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt });
      notify(info);
      return { url: activeBlobUrl, info };
    } catch (err) { console.error('❌ Error cargando modelo desde IndexedDB:', err); return null; }
  },

  async loadModelByName(fileName: string): Promise<{ url: string; info: SavedModelInfo } | null> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = await new Promise<StoredModelRecord | undefined>((resolve, reject) => {
        const req = store.get(`${LIBRARY_PREFIX}${fileName}`);
        req.onsuccess = () => resolve(req.result as StoredModelRecord | undefined);
        req.onerror = () => reject(req.error);
      });
      if (!record || !record.data) return null;
      if (activeBlobUrl && activeFileName === record.fileName) {
        store.put(record, CURRENT_KEY);
        return { url: activeBlobUrl, info: enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt }) };
      }
      store.put(record, CURRENT_KEY);
      if (activeBlobUrl && activeBlobUrl.startsWith('blob:')) URL.revokeObjectURL(activeBlobUrl.split('#')[0]);
      const rawBlobUrl = URL.createObjectURL(record.data);
      activeBlobUrl = `${rawBlobUrl}#${encodeURIComponent(record.fileName)}`;
      activeFileName = record.fileName;
      const info = enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt });
      notify(info);
      return { url: activeBlobUrl, info };
    } catch (err) { console.error('❌ Error cargando modelo de la biblioteca:', err); return null; }
  },

  async getAllSavedModels(): Promise<SavedModelInfo[]> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const keys = await new Promise<IDBValidKey[]>((resolve, reject) => {
        const req = store.getAllKeys();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const libKeys = keys.filter(k => typeof k === 'string' && (k as string).startsWith(LIBRARY_PREFIX));
      const models: SavedModelInfo[] = [];
      for (const k of libKeys) {
        const record = await new Promise<StoredModelRecord | undefined>((resolve) => {
          const req = store.get(k);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(undefined);
        });
        if (record) models.push(enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt }));
      }
      return models.sort((a, b) => b.savedAt - a.savedAt);
    } catch (err) { console.error('❌ Error listando modelos guardados:', err); return []; }
  },

  async deleteSavedModel(fileName: string): Promise<void> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      await new Promise<void>((resolve, reject) => {
        const req = store.delete(`${LIBRARY_PREFIX}${fileName}`);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      const profiles = loadProfiles();
      if (profiles[fileName]) { delete profiles[fileName]; saveProfiles(profiles); }
      const current = await this.getModelInfo();
      if (current && current.fileName === fileName) await this.clearModel();
    } catch (err) { console.error('❌ Error eliminando modelo guardado:', err); }
  },

  async getModelInfo(): Promise<SavedModelInfo | null> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const record = await new Promise<StoredModelRecord | undefined>((resolve, reject) => {
        const req = store.get(CURRENT_KEY);
        req.onsuccess = () => resolve(req.result as StoredModelRecord | undefined);
        req.onerror = () => reject(req.error);
      });
      if (!record) return null;
      return enrichWithProfile({ fileName: record.fileName, fileSize: record.fileSize, fileType: record.fileType, savedAt: record.savedAt });
    } catch { return null; }
  },

  async loadModelByNickname(query: string): Promise<{ url: string; info: SavedModelInfo } | null> {
    try {
      const q = query.trim().toLowerCase();
      const profiles = loadProfiles();
      let matchedFileName: string | undefined;
      for (const [fn, p] of Object.entries(profiles)) {
        if (p.displayName?.toLowerCase() === q) { matchedFileName = fn; break; }
      }
      if (!matchedFileName) {
        for (const [fn, p] of Object.entries(profiles)) {
          const dn = p.displayName?.toLowerCase() || '';
          if (dn && (dn.includes(q) || q.includes(dn))) { matchedFileName = fn; break; }
        }
      }
      if (!matchedFileName) {
        for (const [fn, p] of Object.entries(profiles)) {
          const tags = (p.tags || '').toLowerCase().split(/[,\s]+/);
          if (tags.some(t => t && (t.includes(q) || q.includes(t)))) { matchedFileName = fn; break; }
        }
      }
      if (!matchedFileName) {
        for (const [fn, p] of Object.entries(profiles)) {
          if (p.origin?.toLowerCase().includes(q)) { matchedFileName = fn; break; }
        }
      }
      if (!matchedFileName) {
        const allModels = await this.getAllSavedModels();
        const byFileName = allModels.find(m => m.fileName.toLowerCase().includes(q));
        if (byFileName) matchedFileName = byFileName.fileName;
      }
      if (!matchedFileName) return null;
      return this.loadModelByName(matchedFileName);
    } catch (err) { console.error('❌ Error buscando modelo por nickname:', err); return null; }
  },

  async clearModel(): Promise<void> {
    try {
      const db = await getDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      await new Promise<void>((resolve, reject) => {
        const req = store.delete(CURRENT_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      if (activeBlobUrl && activeBlobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(activeBlobUrl.split('#')[0]);
        activeBlobUrl = null;
        activeFileName = null;
      }
      notify(null);
    } catch (err) { console.error('❌ Error borrando modelo de IndexedDB:', err); }
  },

  subscribe(fn: ModelChangeListener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};
