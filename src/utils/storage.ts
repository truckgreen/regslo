import type { WrappedData } from '../types/wrapped';
import { createDefaultWrapped } from '../data/defaultWrapped';
import { safeParseBackup } from './wrappedLogic';

export async function loadWrappedData(): Promise<WrappedData> {
  try {
    const response = await fetch('/api/wrapped', { cache: 'no-store' });
    if (!response.ok) throw new Error('No se pudo cargar desde el servidor.');
    const raw = await response.text();
    const parsed = safeParseBackup(raw);
    if (parsed.ok) {
      return parsed.data;
    }
    return createDefaultWrapped();
  } catch {
    return createDefaultWrapped();
  }
}

export async function saveWrappedData(data: WrappedData): Promise<boolean> {
  try {
    const response = await fetch('/api/wrapped', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) return false;
    return true;
  } catch {
    return false;
  }
}

export async function resetWrappedData(): Promise<WrappedData> {
  const defaults = createDefaultWrapped();
  try {
    await saveWrappedData(defaults);
  } catch {}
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

/** Compresses an uploaded image so it fits safely inside localStorage. */
export function compressImageFile(file: File, maxDimension = 1100, quality = 0.78): Promise<string> {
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
