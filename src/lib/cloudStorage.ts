import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type {
  AudioPresetId,
  CustomNotification,
  LoveReason,
  MomentItem,
  SongItem,
  WrappedData,
} from '../types/wrapped';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';

export const WRAP_ID = 'main';
const MAX_IMAGE_DATA_URL_LEN = 750_000;
const VALID_PRESETS: AudioPresetId[] = [
  'piano-medianoche',
  'lluvia-invierno',
  'vals-octubre',
  'luz-vela',
  'cafe-contigo',
  'brisa-24',
];

function sanitizeId(raw: string, fallbackPrefix: string, index: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  if (cleaned.length >= 1 && cleaned.length <= 120) return cleaned;
  return `${fallbackPrefix}-${index + 1}`;
}

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizePreset(val: unknown): AudioPresetId {
  return VALID_PRESETS.includes(val as AudioPresetId) ? (val as AudioPresetId) : 'piano-medianoche';
}

export interface CloudLoadResult {
  exists: boolean;
  ownerId: string | null;
  data: WrappedData | null;
}

export interface CloudSyncHashes {
  main: string;
  settings: string;
  moments: Record<string, string>;
  songs: Record<string, string>;
}

export interface CloudSyncResult {
  ownerId: string;
  hashes: CloudSyncHashes;
  skippedAudioCount: number;
  skippedOversizedPhotos: number;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

function buildMainPayload(data: WrappedData) {
  const safeReasons: LoveReason[] = data.reasons.slice(0, 20).map((r, idx) => ({
    id: sanitizeId(r.id, 'reason', idx),
    title: clampString(r.title.trim() || `Razón ${idx + 1}`, 120),
    detail: clampString(r.detail ?? '', 500),
  }));

  const safeNotifications: CustomNotification[] = data.notifications.slice(0, 25).map((n, idx) => ({
    id: sanitizeId(n.id, 'notif', idx),
    kind: n.kind === 'teaser' ? 'teaser' : 'lock',
    title: clampString(n.title.trim() || 'Mensaje', 120),
    message: clampString(n.message.trim() || '...', 500),
    daysBeforeUnlock: clampNumber(n.daysBeforeUnlock, 0, 365, 0),
  }));

  const rawCover = data.profile.coverImageUrl ?? '';
  const coverImageUrl = rawCover.length <= MAX_IMAGE_DATA_URL_LEN ? rawCover : '';

  return {
    payload: {
      isPublic: true,
      version: 1,
      profile: {
        creatorName: clampString(data.profile.creatorName.trim(), 80),
        partnerName: clampString(data.profile.partnerName.trim() || 'Amor', 80),
        year: clampNumber(data.profile.year, 2000, 2100, 2026),
        headline: clampString(data.profile.headline.trim(), 160),
        subheadline: clampString(data.profile.subheadline.trim(), 400),
        coverImageUrl,
        unlockDateIso: clampString(data.profile.unlockDateIso.trim() || '2026-12-24T00:00:00', 40),
        city: clampString(data.profile.city.trim(), 100),
        anniversaryLabel: clampString(data.profile.anniversaryLabel.trim(), 100),
        loveLetterTitle: clampString(data.profile.loveLetterTitle.trim(), 160),
        loveLetterBody: clampString(data.profile.loveLetterBody ?? '', 6000),
        loveLetterSignoff: clampString(data.profile.loveLetterSignoff.trim(), 200),
      },
      stats: {
        daysTogether: clampNumber(data.stats.daysTogether, 0, 100_000, 0),
        datesCount: clampNumber(data.stats.datesCount, 0, 100_000, 0),
        hoursTalking: clampNumber(data.stats.hoursTalking, 0, 1_000_000, 0),
        tripsCount: clampNumber(data.stats.tripsCount, 0, 10_000, 0),
        songsShared: clampNumber(data.stats.songsShared, 0, 1_000_000, 0),
        favoritePhrase: clampString(data.stats.favoritePhrase ?? '', 300),
      },
      reasons: safeReasons,
      notifications: safeNotifications,
      remindersEnabled: Boolean(data.remindersEnabled),
    },
    coverSkipped: rawCover.length > MAX_IMAGE_DATA_URL_LEN,
  };
}

function buildMomentPayload(moment: MomentItem, index: number) {
  const id = sanitizeId(moment.id, 'moment', index);
  const rawImg = moment.imageUrl ?? '';
  const imageUrl = rawImg.length <= MAX_IMAGE_DATA_URL_LEN ? rawImg : '';
  return {
    id,
    imageSkipped: rawImg.length > MAX_IMAGE_DATA_URL_LEN,
    payload: {
      id,
      order: clampNumber(index, 0, 200, 0),
      title: clampString(moment.title.trim() || 'Recuerdo especial', 160),
      dateLabel: clampString(moment.dateLabel.trim() || '2026', 80),
      location: clampString(moment.location ?? '', 120),
      chapter: clampString(moment.chapter ?? '', 80),
      description: clampString(moment.description ?? '', 2000),
      imageUrl,
      songId: clampString(moment.songId ?? '', 128),
    },
  };
}

function buildSongPayload(song: SongItem, index: number) {
  const id = sanitizeId(song.id, 'song', index);
  const rawAudio = (song.customAudioUrl ?? '').trim();
  const audioSkipped = rawAudio.length > 4000;
  const customAudioUrl = audioSkipped ? '' : rawAudio;
  return {
    id,
    audioSkipped,
    payload: {
      id,
      order: clampNumber(index, 0, 200, 0),
      title: clampString(song.title.trim() || 'Canción', 160),
      artist: clampString(song.artist.trim() || 'Artista', 160),
      albumOrNote: clampString(song.albumOrNote ?? '', 240),
      lyricQuote: clampString(song.lyricQuote ?? '', 400),
      durationSec: clampNumber(song.durationSec, 15, 900, 180),
      presetId: sanitizePreset(song.presetId),
      accentColor: clampString(song.accentColor ?? '#e14d6a', 24),
      customAudioUrl,
      spotifyUrl: clampString((song.spotifyUrl ?? '').trim(), 2000),
    },
  };
}

export function computeCloudHashes(data: WrappedData): CloudSyncHashes {
  const mainBuilt = buildMainPayload(data);
  const moments: Record<string, string> = {};
  data.moments.slice(0, 50).forEach((m, idx) => {
    const built = buildMomentPayload(m, idx);
    moments[built.id] = JSON.stringify(built.payload);
  });
  const songs: Record<string, string> = {};
  data.songs.slice(0, 50).forEach((s, idx) => {
    const built = buildSongPayload(s, idx);
    songs[built.id] = JSON.stringify(built.payload);
  });
  return {
    main: JSON.stringify(mainBuilt.payload),
    settings: JSON.stringify({ editorPin: clampString(data.profile.editorPin.trim(), 24) }),
    moments,
    songs,
  };
}

export async function loadWrappedFromCloud(currentUid?: string | null): Promise<CloudLoadResult> {
  const wrapPath = `wraps/${WRAP_ID}`;
  let wrapSnap;
  try {
    wrapSnap = await getDoc(doc(db, 'wraps', WRAP_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, wrapPath);
  }

  if (!wrapSnap.exists()) {
    return { exists: false, ownerId: null, data: null };
  }

  const wrapData = wrapSnap.data() as Record<string, unknown>;
  const ownerId = typeof wrapData.ownerId === 'string' ? wrapData.ownerId : null;

  const momentsPath = `wraps/${WRAP_ID}/moments`;
  let momentsSnap;
  try {
    momentsSnap = await getDocs(
      query(collection(db, 'wraps', WRAP_ID, 'moments'), orderBy('order', 'asc'), limit(50)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, momentsPath);
  }

  const songsPath = `wraps/${WRAP_ID}/songs`;
  let songsSnap;
  try {
    songsSnap = await getDocs(
      query(collection(db, 'wraps', WRAP_ID, 'songs'), orderBy('order', 'asc'), limit(50)),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, songsPath);
  }

  let editorPin = '';
  if (currentUid && ownerId && currentUid === ownerId) {
    const settingsPath = `wraps/${WRAP_ID}/private/settings`;
    try {
      const settingsSnap = await getDoc(doc(db, 'wraps', WRAP_ID, 'private', 'settings'));
      if (settingsSnap.exists()) {
        const sData = settingsSnap.data() as Record<string, unknown>;
        if (typeof sData.editorPin === 'string') {
          editorPin = sData.editorPin;
        }
      }
    } catch {
      // Keep editorPin empty if private read fails for unverified sessions
    }
  }

  const profileRaw = (wrapData.profile ?? {}) as Record<string, unknown>;
  const statsRaw = (wrapData.stats ?? {}) as Record<string, unknown>;

  const moments: MomentItem[] = momentsSnap.docs.map((d) => {
    const m = d.data() as Record<string, unknown>;
    return {
      id: typeof m.id === 'string' ? m.id : d.id,
      title: String(m.title ?? ''),
      dateLabel: String(m.dateLabel ?? ''),
      location: String(m.location ?? ''),
      chapter: String(m.chapter ?? ''),
      description: String(m.description ?? ''),
      imageUrl: String(m.imageUrl ?? ''),
      songId: m.songId ? String(m.songId) : undefined,
    };
  });

  const songs: SongItem[] = songsSnap.docs.map((d) => {
    const s = d.data() as Record<string, unknown>;
    return {
      id: typeof s.id === 'string' ? s.id : d.id,
      title: String(s.title ?? ''),
      artist: String(s.artist ?? ''),
      albumOrNote: String(s.albumOrNote ?? ''),
      lyricQuote: String(s.lyricQuote ?? ''),
      durationSec: Number(s.durationSec) || 180,
      presetId: sanitizePreset(s.presetId),
      accentColor: String(s.accentColor ?? '#e14d6a'),
      customAudioUrl: s.customAudioUrl ? String(s.customAudioUrl) : undefined,
      spotifyUrl: s.spotifyUrl ? String(s.spotifyUrl) : undefined,
    };
  });

  const data: WrappedData = {
    version: 1,
    profile: {
      creatorName: String(profileRaw.creatorName ?? '').trim(),
      partnerName: String(profileRaw.partnerName ?? '').trim(),
      year: Number(profileRaw.year) || 2026,
      headline: String(profileRaw.headline ?? '').trim(),
      subheadline: String(profileRaw.subheadline ?? '').trim(),
      coverImageUrl: String(profileRaw.coverImageUrl ?? ''),
      unlockDateIso: String(profileRaw.unlockDateIso ?? '2026-12-24T00:00:00').trim(),
      city: String(profileRaw.city ?? '').trim(),
      anniversaryLabel: String(profileRaw.anniversaryLabel ?? '').trim(),
      loveLetterTitle: String(profileRaw.loveLetterTitle ?? '').trim(),
      loveLetterBody: String(profileRaw.loveLetterBody ?? ''),
      loveLetterSignoff: String(profileRaw.loveLetterSignoff ?? '').trim(),
      editorPin,
    },
    stats: {
      daysTogether: Number(statsRaw.daysTogether) || 0,
      datesCount: Number(statsRaw.datesCount) || 0,
      hoursTalking: Number(statsRaw.hoursTalking) || 0,
      tripsCount: Number(statsRaw.tripsCount) || 0,
      songsShared: Number(statsRaw.songsShared) || 0,
      favoritePhrase: String(statsRaw.favoritePhrase ?? ''),
    },
    moments,
    songs,
    reasons: Array.isArray(wrapData.reasons) ? (wrapData.reasons as LoveReason[]) : [],
    notifications: Array.isArray(wrapData.notifications)
      ? (wrapData.notifications as CustomNotification[])
      : [],
    remindersEnabled: Boolean(wrapData.remindersEnabled),
  };

  return { exists: true, ownerId, data };
}

export async function saveWrappedToCloud(
  data: WrappedData,
  user: User,
  previousHashes?: CloudSyncHashes | null,
): Promise<CloudSyncResult> {
  if (!user.emailVerified) {
    throw new Error('Tu correo de Google debe estar verificado para guardar en la nube.');
  }

  let skippedOversizedPhotos = 0;
  let skippedAudioCount = 0;
  const wrapRef = doc(db, 'wraps', WRAP_ID);
  const wrapPath = `wraps/${WRAP_ID}`;

  let existingWrapSnap;
  try {
    existingWrapSnap = await getDoc(wrapRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, wrapPath);
  }

  const mainBuilt = buildMainPayload(data);
  if (mainBuilt.coverSkipped) skippedOversizedPhotos += 1;
  const mainHash = JSON.stringify(mainBuilt.payload);

  if (!existingWrapSnap.exists()) {
    try {
      await setDoc(wrapRef, {
        ...mainBuilt.payload,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, wrapPath);
    }
  } else {
    const existingOwner = existingWrapSnap.data()?.ownerId;
    if (existingOwner !== user.uid) {
      throw new Error('Este Wrapped en la nube pertenece a otra cuenta de Google.');
    }
    if (!previousHashes || previousHashes.main !== mainHash) {
      try {
        await updateDoc(wrapRef, {
          ...mainBuilt.payload,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, wrapPath);
      }
    }
  }

  // Sync private settings (PIN)
  const settingsRef = doc(db, 'wraps', WRAP_ID, 'private', 'settings');
  const settingsPath = `wraps/${WRAP_ID}/private/settings`;
  const settingsPayload = { editorPin: clampString(data.profile.editorPin.trim(), 24) };
  const settingsHash = JSON.stringify(settingsPayload);
  if (!previousHashes || previousHashes.settings !== settingsHash) {
    try {
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        await setDoc(settingsRef, {
          ownerId: user.uid,
          ...settingsPayload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(settingsRef, {
          ...settingsPayload,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, settingsPath);
    }
  }

  // Sync moments subcollection (diffed)
  const momentsColPath = `wraps/${WRAP_ID}/moments`;
  let existingMomentsIds = new Set<string>();
  try {
    const snap = await getDocs(query(collection(db, 'wraps', WRAP_ID, 'moments'), limit(100)));
    existingMomentsIds = new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, momentsColPath);
  }

  const nextMomentHashes: Record<string, string> = {};
  const keptMomentIds = new Set<string>();

  for (let idx = 0; idx < Math.min(data.moments.length, 50); idx++) {
    const built = buildMomentPayload(data.moments[idx], idx);
    if (built.imageSkipped) skippedOversizedPhotos += 1;
    const hash = JSON.stringify(built.payload);
    nextMomentHashes[built.id] = hash;
    keptMomentIds.add(built.id);

    const ref = doc(db, 'wraps', WRAP_ID, 'moments', built.id);
    const path = `${momentsColPath}/${built.id}`;
    if (!existingMomentsIds.has(built.id)) {
      try {
        await setDoc(ref, {
          ...built.payload,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else if (!previousHashes || previousHashes.moments[built.id] !== hash) {
      const { id: _id, ...updatable } = built.payload;
      void _id;
      try {
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  for (const oldId of existingMomentsIds) {
    if (!keptMomentIds.has(oldId)) {
      try {
        await deleteDoc(doc(db, 'wraps', WRAP_ID, 'moments', oldId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${momentsColPath}/${oldId}`);
      }
    }
  }

  // Sync songs subcollection (diffed)
  const songsColPath = `wraps/${WRAP_ID}/songs`;
  let existingSongIds = new Set<string>();
  try {
    const snap = await getDocs(query(collection(db, 'wraps', WRAP_ID, 'songs'), limit(100)));
    existingSongIds = new Set(snap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, songsColPath);
  }

  const nextSongHashes: Record<string, string> = {};
  const keptSongIds = new Set<string>();

  for (let idx = 0; idx < Math.min(data.songs.length, 50); idx++) {
    const built = buildSongPayload(data.songs[idx], idx);
    if (built.audioSkipped) skippedAudioCount += 1;
    const hash = JSON.stringify(built.payload);
    nextSongHashes[built.id] = hash;
    keptSongIds.add(built.id);

    const ref = doc(db, 'wraps', WRAP_ID, 'songs', built.id);
    const path = `${songsColPath}/${built.id}`;
    if (!existingSongIds.has(built.id)) {
      try {
        await setDoc(ref, {
          ...built.payload,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else if (!previousHashes || previousHashes.songs[built.id] !== hash) {
      const { id: _id, ...updatable } = built.payload;
      void _id;
      try {
        await updateDoc(ref, {
          ...updatable,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  for (const oldId of existingSongIds) {
    if (!keptSongIds.has(oldId)) {
      try {
        await deleteDoc(doc(db, 'wraps', WRAP_ID, 'songs', oldId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${songsColPath}/${oldId}`);
      }
    }
  }

  return {
    ownerId: user.uid,
    hashes: {
      main: mainHash,
      settings: settingsHash,
      moments: nextMomentHashes,
      songs: nextSongHashes,
    },
    skippedAudioCount,
    skippedOversizedPhotos,
  };
}
