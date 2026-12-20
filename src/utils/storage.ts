import type { WrappedData } from '../types/wrapped';
import { createDefaultWrapped } from '../data/defaultWrapped';
import { safeParseBackup } from './wrappedLogic';

const STORAGE_KEY = 'nuestro_wrapped_data_v2';
const IDB_NAME = 'nuestro_wrapped_db';
const IDB_STORE = 'wrapped';
const IDB_KEY = 'active';
export const DEFAULT_BACKUP_URL = '/assets/aistudio/nuestro-wrapped-jonatceli--2026_0d455f79.json';

function openWrappedDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readWrappedFromIdb(): Promise<WrappedData | null> {
  const db = await openWrappedDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (!val) {
          resolve(null);
          return;
        }
        const raw = typeof val === 'string' ? val : JSON.stringify(val);
        const parsed = safeParseBackup(raw);
        resolve(parsed.ok ? parsed.data : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeWrappedToIdb(data: WrappedData): Promise<boolean> {
  const db = await openWrappedDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(data, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return false;
  }
  try {
    const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function hasStoredWrappedData(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export async function fetchBundledBackup(): Promise<WrappedData | null> {
  try {
    const res = await fetch(DEFAULT_BACKUP_URL);
    if (!res.ok) return null;
    const raw = await res.text();
    const parsed = safeParseBackup(raw);
    return parsed.ok ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function loadPersistentWrappedData(): Promise<WrappedData | null> {
  const fromIdb = await readWrappedFromIdb();
  if (fromIdb) return fromIdb;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = safeParseBackup(raw);
    if (parsed.ok) {
      // Migrate existing localStorage save into IndexedDB
      void writeWrappedToIdb(parsed.data);
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadWrappedData(): WrappedData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultWrapped();
    }
    const parsed = safeParseBackup(raw);
    if (parsed.ok) {
      return parsed.data;
    }
    return createDefaultWrapped();
  } catch {
    return createDefaultWrapped();
  }
}

export function saveWrappedData(data: WrappedData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Saves to IndexedDB (large quota, survives reloads & restarts) and mirrors to localStorage when it fits. */
export async function savePersistentWrappedData(data: WrappedData): Promise<boolean> {
  const savedLocal = saveWrappedData(data);
  const savedIdb = await writeWrappedToIdb(data);
  return savedIdb || savedLocal;
}

export function resetWrappedData(): WrappedData {
  const defaults = createDefaultWrapped();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
  } catch {
    // ignore quota errors
  }
  void writeWrappedToIdb(defaults);
  return defaults;
}

export function exportWrappedBackup(data: WrappedData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = data.profile.partnerName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'nosotros';
  anchor.href = url;
  anchor.download = `nuestro-wrapped-${safeName}-${data.profile.year}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/** Compresses an uploaded image so it fits safely inside Firestore (1 MB doc limit) and IndexedDB. */
export function compressImageFile(file: File, maxDimension = 960, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function readAudioFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 1_800_000) {
      reject(new Error('El archivo de audio supera 1.8 MB. Usa un enlace directo MP3 o una melodía integrada.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de audio.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export async function triggerBrowserNotification(title: string, body: string): Promise<'sent' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
      return 'sent';
    }
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification(title, { body });
        return 'sent';
      }
      return 'denied';
    }
    return 'denied';
  } catch {
    return 'unsupported';
  }
}
