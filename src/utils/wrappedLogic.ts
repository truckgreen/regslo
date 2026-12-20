import type {
  AudioPresetId,
  CountdownState,
  CustomNotification,
  MomentItem,
  SongItem,
  StorySlide,
  WrappedData,
} from '../types/wrapped';

export const AUDIO_PRESETS: Array<{
  id: AudioPresetId;
  label: string;
  mood: string;
  bpm: number;
}> = [
  { id: 'piano-medianoche', label: 'Piano de Medianoche', mood: 'Íntimo y cálido', bpm: 72 },
  { id: 'lluvia-invierno', label: 'Lluvia de Invierno', mood: 'Suave y nostálgico', bpm: 64 },
  { id: 'vals-octubre', label: 'Vals de Octubre', mood: 'Dulce y lento', bpm: 84 },
  { id: 'luz-vela', label: 'Luz de Vela', mood: 'Acústico sereno', bpm: 68 },
  { id: 'cafe-contigo', label: 'Café Contigo', mood: 'Luminoso y tranquilo', bpm: 78 },
  { id: 'brisa-24', label: 'Brisa del 24', mood: 'Emotivo y envolvente', bpm: 70 },
];

export function getUnlockDateIso(year: number): string {
  return `${year}-12-24T00:00:00`;
}

/** Parses YYYY-MM-DDTHH:mm:ss as local wall-clock time so Dec 24 unlocks at local midnight. */
export function parseLocalDateMs(isoLike: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(
    isoLike.trim(),
  );
  if (!match) {
    const parsed = Date.parse(isoLike);
    return Number.isFinite(parsed) ? parsed : Date.now();
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const second = Number(match[6] ?? 0);
  return new Date(year, month, day, hour, minute, second, 0).getTime();
}

export function formatUnlockLabel(isoLike: string): string {
  const ms = parseLocalDateMs(isoLike);
  const date = new Date(ms);
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const base = `${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
  const hours = date.getHours();
  const minutes = date.getMinutes();
  if (hours !== 0 || minutes !== 0) {
    return `${base} · ${pad2(hours)}:${pad2(minutes)}`;
  }
  return base;
}

export function getCountdownState(nowMs: number, unlockIso: string): CountdownState {
  const targetMs = parseLocalDateMs(unlockIso);
  const targetYear = new Date(targetMs).getFullYear();
  const yearStartMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
  const span = Math.max(1, targetMs - yearStartMs);
  const progressRaw = ((nowMs - yearStartMs) / span) * 100;
  const progressPercent = Math.min(100, Math.max(0, Number(progressRaw.toFixed(1))));

  const totalMsRemaining = Math.max(0, targetMs - nowMs);
  const isUnlocked = totalMsRemaining === 0;

  const totalSeconds = Math.floor(totalMsRemaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isUnlocked,
    totalMsRemaining,
    days,
    hours,
    minutes,
    seconds,
    progressPercent,
    unlockLabel: formatUnlockLabel(unlockIso),
  };
}

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getLockMessage(
  notifications: CustomNotification[],
  attemptIndex: number,
  unlockLabel = '24 de diciembre',
): { title: string; message: string } {
  const lockList = notifications.filter((n) => n.kind === 'lock' && n.message.trim().length > 0);
  if (lockList.length === 0) {
    return {
      title: 'Aún no es el momento',
      message: `Este regalo se abrirá el ${unlockLabel}. Guarda tu emoción unos días más.`,
    };
  }
  const picked = lockList[Math.abs(attemptIndex) % lockList.length];
  return {
    title: picked.title.trim() || 'Todavía no puedes abrirlo',
    message: picked.message.trim(),
  };
}

export function getTeaserBuckets(
  notifications: CustomNotification[],
  daysRemaining: number,
  isUnlocked: boolean,
): { unlocked: CustomNotification[]; locked: CustomNotification[] } {
  const teasers = notifications
    .filter((n) => n.kind === 'teaser')
    .slice()
    .sort((a, b) => b.daysBeforeUnlock - a.daysBeforeUnlock);

  const unlocked: CustomNotification[] = [];
  const locked: CustomNotification[] = [];

  for (const item of teasers) {
    if (isUnlocked || daysRemaining <= item.daysBeforeUnlock) {
      unlocked.push(item);
    } else {
      locked.push(item);
    }
  }
  return { unlocked, locked };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateMomentInput(input: {
  title: string;
  dateLabel: string;
  description: string;
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Escribe un título para este momento.' };
  }
  if (!input.dateLabel.trim()) {
    return { valid: false, error: 'Indica la fecha o mes del recuerdo.' };
  }
  if (input.description.trim().length < 6) {
    return { valid: false, error: 'Cuenta un poquito más sobre lo que vivieron.' };
  }
  return { valid: true };
}

export function validateSongInput(input: {
  title: string;
  artist: string;
  durationSec: number;
  customAudioUrl?: string;
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Escribe el título de la canción.' };
  }
  if (!input.artist.trim()) {
    return { valid: false, error: 'Escribe el artista o dedicación.' };
  }
  if (!Number.isFinite(input.durationSec) || input.durationSec < 15 || input.durationSec > 900) {
    return { valid: false, error: 'La duración debe estar entre 15 y 900 segundos.' };
  }
  if (input.customAudioUrl && input.customAudioUrl.trim().length > 0) {
    const url = input.customAudioUrl.trim();
    const okProtocol =
      url.startsWith('https://') || url.startsWith('http://') || url.startsWith('data:audio/');
    if (!okProtocol) {
      return { valid: false, error: 'Usa un enlace de audio http(s) válido o sube un archivo.' };
    }
  }
  return { valid: true };
}

export function validateNotificationInput(input: {
  title: string;
  message: string;
  kind: 'lock' | 'teaser';
  daysBeforeUnlock: number;
}): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Escribe un título para la notificación.' };
  }
  if (input.message.trim().length < 4) {
    return { valid: false, error: 'Escribe el mensaje personalizado.' };
  }
  if (input.kind === 'teaser' && (input.daysBeforeUnlock < 0 || input.daysBeforeUnlock > 365)) {
    return { valid: false, error: 'Los días antes del 24 deben estar entre 0 y 365.' };
  }
  return { valid: true };
}

export function validateReasonInput(input: { title: string; detail: string }): ValidationResult {
  if (!input.title.trim()) {
    return { valid: false, error: 'Escribe el título de la razón.' };
  }
  if (!input.detail.trim()) {
    return { valid: false, error: 'Agrega una pequeña explicación.' };
  }
  return { valid: true };
}

export function buildWrappedSlides(data: WrappedData): StorySlide[] {
  const slides: StorySlide[] = [
    {
      id: 'cover',
      kind: 'cover',
      kicker: `Edición ${data.profile.year}`,
      title: data.profile.headline || `Nuestro ${data.profile.year}`,
      subtitle: `${data.profile.partnerName} & ${data.profile.creatorName}`,
      imageUrl: data.profile.coverImageUrl,
    },
    {
      id: 'stats',
      kind: 'stats',
      kicker: 'El año en cifras',
      title: `Todo lo que construimos este ${data.profile.year}`,
      stats: data.stats,
    },
  ];

  if (data.songs.length > 0) {
    slides.push({
      id: 'top-song',
      kind: 'top-song',
      kicker: 'Nuestra canción del año',
      title: 'La melodía que me lleva directo a ti',
      song: data.songs[0],
    });
  }

  data.moments.forEach((moment: MomentItem, idx: number) => {
    slides.push({
      id: `moment-${moment.id}`,
      kind: 'moment',
      kicker: `Momento ${idx + 1} de ${data.moments.length}`,
      moment,
      index: idx,
      total: data.moments.length,
    });
  });

  if (data.reasons.length > 0) {
    slides.push({
      id: 'reasons',
      kind: 'reasons',
      kicker: 'Lo que más amé de ti',
      title: 'Pequeñas cosas que hicieron enorme este año',
      reasons: data.reasons,
    });
  }

  if (data.songs.length > 0) {
    slides.push({
      id: 'playlist',
      kind: 'playlist',
      kicker: 'Tu banda sonora',
      title: `Las ${Math.min(5, data.songs.length)} canciones que nos definieron`,
      songs: data.songs.slice(0, 5),
    });
  }

  const teasers = data.notifications
    .filter((n) => n.kind === 'teaser')
    .slice()
    .sort((a, b) => b.daysBeforeUnlock - a.daysBeforeUnlock);

  if (teasers.length > 0) {
    slides.push({
      id: 'teasers',
      kind: 'teasers',
      kicker: 'Cápsula del 24',
      title: 'Los mensajes que te fui dejando en el camino',
      teasers,
    });
  }

  slides.push({
    id: 'letter',
    kind: 'letter',
    kicker: `24 de diciembre de ${data.profile.year}`,
    title: data.profile.loveLetterTitle || 'Feliz Nochebuena, mi amor',
    body: data.profile.loveLetterBody,
    signoff: data.profile.loveLetterSignoff || `Siempre tuyo, ${data.profile.creatorName}`,
    partnerName: data.profile.partnerName,
    creatorName: data.profile.creatorName,
    year: data.profile.year,
  });

  return slides;
}

export function reorderItems<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = list.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

const NON_DIRECT_AUDIO_HOSTS = [
  'open.spotify.com',
  'spotify.com',
  'music.apple.com',
  'youtube.com',
  'youtu.be',
  'soundcloud.com',
];

/** Returns true only for data URIs or direct http(s) audio links, rejecting streaming web pages like Spotify. */
export function isDirectPlayableAudioUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:audio/')) return true;
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return !NON_DIRECT_AUDIO_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
  } catch {
    return false;
  }
}

export function isLegacyDemoData(data: WrappedData): boolean {
  return (
    data.profile.creatorName.trim() === 'Mateo' &&
    data.profile.partnerName.trim() === 'Camila' &&
    data.moments.some((m) => m.id === 'moment-coffee')
  );
}

export function safeParseBackup(
  rawJson: string,
): { ok: true; data: WrappedData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<WrappedData>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'El archivo no tiene un formato válido.' };
    }
    if (!parsed.profile || typeof parsed.profile.partnerName !== 'string') {
      return { ok: false, error: 'Faltan los datos de pareja en el respaldo.' };
    }
    if (!Array.isArray(parsed.moments) || !Array.isArray(parsed.songs)) {
      return { ok: false, error: 'Faltan los momentos o la playlist en el respaldo.' };
    }
    if (!parsed.stats || typeof parsed.stats.daysTogether !== 'number') {
      return { ok: false, error: 'Faltan las estadísticas del año.' };
    }
    const safeSongs: SongItem[] = parsed.songs.filter(
      (s): s is SongItem => Boolean(s && typeof s.id === 'string' && typeof s.title === 'string'),
    );
    const safeMoments: MomentItem[] = parsed.moments.filter(
      (m): m is MomentItem => Boolean(m && typeof m.id === 'string' && typeof m.title === 'string'),
    );
    const normalized: WrappedData = {
      version: 1,
      profile: {
        creatorName: (parsed.profile.creatorName ?? '').trim(),
        partnerName: parsed.profile.partnerName.trim(),
        year: Number(parsed.profile.year) || 2026,
        headline: (parsed.profile.headline ?? 'Nuestro Wrapped').trim(),
        subheadline: (parsed.profile.subheadline ?? '').trim(),
        coverImageUrl: parsed.profile.coverImageUrl ?? '',
        unlockDateIso: (parsed.profile.unlockDateIso ?? getUnlockDateIso(2026)).trim(),
        city: (parsed.profile.city ?? '').trim(),
        anniversaryLabel: (parsed.profile.anniversaryLabel ?? '').trim(),
        loveLetterTitle: (parsed.profile.loveLetterTitle ?? 'Para ti').trim(),
        loveLetterBody: parsed.profile.loveLetterBody ?? '',
        loveLetterSignoff: (parsed.profile.loveLetterSignoff ?? '').trim(),
        editorPin: (parsed.profile.editorPin ?? '').trim(),
      },
      stats: parsed.stats,
      moments: safeMoments,
      songs: safeSongs,
      reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      remindersEnabled: Boolean(parsed.remindersEnabled),
    };
    return { ok: true, data: normalized };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON. Revisa que esté completo.' };
  }
}
