import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Cloud,
  Download,
  Eye,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AudioPresetId,
  CustomNotification,
  MomentItem,
  SongItem,
  StudioTab,
  WrappedData,
} from '../types/wrapped';
import {
  AUDIO_PRESETS,
  formatDuration,
  getUnlockDateIso,
  reorderItems,
  safeParseBackup,
  validateMomentInput,
  validateNotificationInput,
  validateReasonInput,
  validateSongInput,
} from '../utils/wrappedLogic';
import { compressImageFile, exportWrappedBackup, readAudioFileAsDataUrl } from '../utils/storage';
import { SmartImage } from './SmartImage';

interface StudioEditorProps {
  data: WrappedData;
  onChange: (next: WrappedData) => void;
  onLaunchPreview: () => void;
  onResetDefaults: () => void;
  onPlaySongById: (songId: string) => void;
  onNotify: (title: string, message: string, tone?: 'romantic' | 'info' | 'success' | 'warning') => void;
  cloudUserEmail: string | null;
  cloudUserIsOwner: boolean;
  cloudExists: boolean;
  cloudSyncState: 'idle' | 'syncing' | 'synced' | 'error';
  cloudErrorMsg: string;
  onCloudSignIn: () => void;
  onCloudSignOut: () => void;
  onCloudSyncNow: () => void;
}

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: 'pareja', label: 'Pareja y carta' },
  { id: 'momentos', label: 'Momentos' },
  { id: 'playlist', label: 'Playlist' },
  { id: 'notificaciones', label: 'Notificaciones' },
  { id: 'respaldo', label: 'Respaldo' },
];

export function StudioEditor({
  data,
  onChange,
  onLaunchPreview,
  onResetDefaults,
  onPlaySongById,
  onNotify,
  cloudUserEmail,
  cloudUserIsOwner,
  cloudExists,
  cloudSyncState,
  cloudErrorMsg,
  onCloudSignIn,
  onCloudSignOut,
  onCloudSyncNow,
}: StudioEditorProps) {
  const [tab, setTab] = useState<StudioTab>('pareja');

  // Moment form state
  const [momentForm, setMomentForm] = useState({
    title: '',
    dateLabel: '',
    location: '',
    chapter: '',
    description: '',
    imageUrl: '',
    songId: '',
  });
  const [momentError, setMomentError] = useState('');

  // Song form state
  const [songForm, setSongForm] = useState({
    title: '',
    artist: '',
    albumOrNote: '',
    lyricQuote: '',
    durationSec: 180,
    presetId: 'piano-medianoche' as AudioPresetId,
    customAudioUrl: '',
    spotifyUrl: '',
    accentColor: '#e14d6a',
  });
  const [songError, setSongError] = useState('');

  // Reason form state
  const [reasonForm, setReasonForm] = useState({ title: '', detail: '' });
  const [reasonError, setReasonError] = useState('');

  // Notification form state
  const [notifForm, setNotifForm] = useState({
    kind: 'teaser' as 'lock' | 'teaser',
    title: '',
    message: '',
    daysBeforeUnlock: 3,
  });
  const [notifError, setNotifError] = useState('');

  const [backupError, setBackupError] = useState('');

  const updateProfile = <K extends keyof WrappedData['profile']>(
    key: K,
    value: WrappedData['profile'][K],
  ) => {
    const nextProfile = { ...data.profile, [key]: value };
    if (key === 'year' && typeof value === 'number' && value >= 2020 && value <= 2100) {
      nextProfile.unlockDateIso = getUnlockDateIso(value);
    }
    onChange({ ...data, profile: nextProfile });
  };

  const updateStats = <K extends keyof WrappedData['stats']>(
    key: K,
    value: WrappedData['stats'][K],
  ) => {
    onChange({ ...data, stats: { ...data.stats, [key]: value } });
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      updateProfile('coverImageUrl', compressed);
      onNotify('Portada actualizada', 'Tu fotografía se guardó en este dispositivo.', 'success');
    } catch (err) {
      onNotify('No se pudo cargar', err instanceof Error ? err.message : 'Archivo inválido.', 'warning');
    }
  };

  const handleMomentImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setMomentForm((prev) => ({ ...prev, imageUrl: compressed }));
      onNotify('Foto lista', 'Imagen optimizada y añadida al formulario.', 'success');
    } catch (err) {
      setMomentError(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    }
  };

  const handleSongAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readAudioFileAsDataUrl(file);
      setSongForm((prev) => ({ ...prev, customAudioUrl: url }));
      onNotify('Audio cargado', 'Se reproducirá tu archivo en la playlist.', 'success');
    } catch (err) {
      setSongError(err instanceof Error ? err.message : 'Archivo de audio no compatible.');
    }
  };

  const handleAddMoment = (e: FormEvent) => {
    e.preventDefault();
    const check = validateMomentInput(momentForm);
    if (!check.valid) {
      setMomentError(check.error || 'Revisa los campos.');
      return;
    }
    const created: MomentItem = {
      id: `moment-${Date.now()}`,
      title: momentForm.title.trim(),
      dateLabel: momentForm.dateLabel.trim(),
      location: momentForm.location.trim() || 'Nuestro lugar',
      chapter: momentForm.chapter.trim() || 'Recuerdo especial',
      description: momentForm.description.trim(),
      imageUrl: momentForm.imageUrl.trim(),
      songId: momentForm.songId || undefined,
    };
    onChange({ ...data, moments: [...data.moments, created] });
    setMomentForm({
      title: '',
      dateLabel: '',
      location: '',
      chapter: '',
      description: '',
      imageUrl: '',
      songId: '',
    });
    setMomentError('');
    onNotify('Momento añadido', `Se guardó "${created.title}" en tu Wrapped.`, 'success');
  };

  const handleAddSong = (e: FormEvent) => {
    e.preventDefault();
    const check = validateSongInput(songForm);
    if (!check.valid) {
      setSongError(check.error || 'Revisa los campos de la canción.');
      return;
    }
    const created: SongItem = {
      id: `song-${Date.now()}`,
      title: songForm.title.trim(),
      artist: songForm.artist.trim(),
      albumOrNote: songForm.albumOrNote.trim() || 'Parte de nuestro año',
      lyricQuote: songForm.lyricQuote.trim() || 'Esta canción siempre me recuerda a ti.',
      durationSec: Number(songForm.durationSec),
      presetId: songForm.presetId,
      customAudioUrl: songForm.customAudioUrl.trim() || undefined,
      spotifyUrl: songForm.spotifyUrl.trim() || undefined,
      accentColor: songForm.accentColor,
    };
    onChange({ ...data, songs: [...data.songs, created] });
    setSongForm({
      title: '',
      artist: '',
      albumOrNote: '',
      lyricQuote: '',
      durationSec: 180,
      presetId: 'piano-medianoche',
      customAudioUrl: '',
      spotifyUrl: '',
      accentColor: '#e14d6a',
    });
    setSongError('');
    onNotify('Canción añadida', `"${created.title}" ya forma parte de la playlist.`, 'success');
  };

  const handleAddReason = (e: FormEvent) => {
    e.preventDefault();
    const check = validateReasonInput(reasonForm);
    if (!check.valid) {
      setReasonError(check.error || 'Completa la razón.');
      return;
    }
    onChange({
      ...data,
      reasons: [
        ...data.reasons,
        {
          id: `reason-${Date.now()}`,
          title: reasonForm.title.trim(),
          detail: reasonForm.detail.trim(),
        },
      ],
    });
    setReasonForm({ title: '', detail: '' });
    setReasonError('');
    onNotify('Razón guardada', 'Aparecerá en el capítulo "Lo que más amé de ti".', 'success');
  };

  const handleAddNotification = (e: FormEvent) => {
    e.preventDefault();
    const check = validateNotificationInput(notifForm);
    if (!check.valid) {
      setNotifError(check.error || 'Revisa el mensaje.');
      return;
    }
    const created: CustomNotification = {
      id: `notif-${Date.now()}`,
      kind: notifForm.kind,
      title: notifForm.title.trim(),
      message: notifForm.message.trim(),
      daysBeforeUnlock: notifForm.kind === 'lock' ? 0 : Number(notifForm.daysBeforeUnlock),
    };
    onChange({ ...data, notifications: [...data.notifications, created] });
    setNotifForm({ kind: 'teaser', title: '', message: '', daysBeforeUnlock: 3 });
    setNotifError('');
    onNotify('Notificación guardada', `Se añadió "${created.title}".`, 'success');
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = safeParseBackup(String(reader.result));
      if (!parsed.ok) {
        setBackupError(parsed.error);
        return;
      }
      setBackupError('');
      onChange(parsed.data);
      onNotify('Respaldo restaurado', 'Tus recuerdos, canciones y mensajes se cargaron.', 'success');
    };
    reader.readAsText(file);
  };

  const inputClass =
    'w-full rounded-xl border border-white/10 bg-[#0c0a0b] px-3.5 py-2.5 text-sm text-[#f7f1eb] placeholder:text-[#b9a9a4]/50 focus:border-[#dfb479] focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-medium text-[#b9a9a4]';

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm text-[#dfb479]">Panel de personalización</p>
          <h1 className="font-display mt-1.5 text-3xl font-semibold tracking-tight text-[#f7f1eb] sm:text-4xl">
            Arma vuestro Wrapped del 24
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#b9a9a4]">
            Todo se guarda automáticamente en este navegador. Usa la vista previa para comprobar cómo
            lo verá el 24 de diciembre.
          </p>
        </div>

        <button
          type="button"
          onClick={onLaunchPreview}
          data-testid="preview-wrapped-btn"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full bg-[#e14d6a] px-5 py-2.5 text-sm font-semibold text-[#f7f1eb] transition-colors hover:bg-[#ec5d78]"
        >
          <Eye className="h-4 w-4" />
          Vista previa del 24
        </button>
      </div>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Secciones de edición"
        className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl bg-[#151113] p-1.5"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#251b1f] text-[#f7f1eb]'
                  : 'text-[#b9a9a4] hover:bg-white/[0.04] hover:text-[#f7f1eb]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Pareja y Carta */}
      {tab === 'pareja' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">Datos principales</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="partner-name" className={labelClass}>Nombre de tu novia</label>
                  <input
                    id="partner-name"
                    type="text"
                    value={data.profile.partnerName}
                    onChange={(e) => updateProfile('partnerName', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="creator-name" className={labelClass}>Tu nombre</label>
                  <input
                    id="creator-name"
                    type="text"
                    value={data.profile.creatorName}
                    onChange={(e) => updateProfile('creatorName', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wrap-year" className={labelClass}>Año del Wrapped</label>
                  <input
                    id="wrap-year"
                    type="number"
                    min={2020}
                    max={2100}
                    value={data.profile.year}
                    onChange={(e) => updateProfile('year', Number(e.target.value) || 2026)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="wrap-unlock" className={labelClass}>Fecha de desbloqueo</label>
                  <input
                    id="wrap-unlock"
                    type="datetime-local"
                    value={data.profile.unlockDateIso.slice(0, 16)}
                    onChange={(e) => updateProfile('unlockDateIso', `${e.target.value}:00`)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="wrap-city" className={labelClass}>Ciudad</label>
                  <input
                    id="wrap-city"
                    type="text"
                    value={data.profile.city}
                    onChange={(e) => updateProfile('city', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wrap-anniv" className={labelClass}>Aniversario / inicio</label>
                  <input
                    id="wrap-anniv"
                    type="text"
                    value={data.profile.anniversaryLabel}
                    onChange={(e) => updateProfile('anniversaryLabel', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="wrap-headline" className={labelClass}>Titular de portada</label>
                  <input
                    id="wrap-headline"
                    type="text"
                    value={data.profile.headline}
                    onChange={(e) => updateProfile('headline', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="wrap-subheadline" className={labelClass}>Mensaje de portada</label>
                  <textarea
                    id="wrap-subheadline"
                    rows={3}
                    value={data.profile.subheadline}
                    onChange={(e) => updateProfile('subheadline', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="wrap-pin" className={labelClass}>
                    PIN opcional para proteger el editor (déjalo vacío si no lo necesitas)
                  </label>
                  <input
                    id="wrap-pin"
                    type="text"
                    maxLength={8}
                    value={data.profile.editorPin}
                    onChange={(e) => updateProfile('editorPin', e.target.value)}
                    placeholder="Ejemplo: 2412"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
                Carta final del 24 de diciembre
              </h2>
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="letter-title" className={labelClass}>Título</label>
                  <input
                    id="letter-title"
                    type="text"
                    value={data.profile.loveLetterTitle}
                    onChange={(e) => updateProfile('loveLetterTitle', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="letter-body" className={labelClass}>Mensaje</label>
                  <textarea
                    id="letter-body"
                    rows={6}
                    value={data.profile.loveLetterBody}
                    onChange={(e) => updateProfile('loveLetterBody', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="letter-signoff" className={labelClass}>Cierre / firma</label>
                  <input
                    id="letter-signoff"
                    type="text"
                    value={data.profile.loveLetterSignoff}
                    onChange={(e) => updateProfile('loveLetterSignoff', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">Foto de portada</h2>
              <div className="mt-4 aspect-[4/3] overflow-hidden rounded-xl border border-white/10">
                <SmartImage src={data.profile.coverImageUrl} alt="Portada" className="h-full w-full" />
              </div>
              <div className="mt-4 space-y-3">
                <label className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c0a0b] px-4 text-sm font-medium text-[#f7f1eb] hover:border-[#dfb479]">
                  <Upload className="h-4 w-4 text-[#dfb479]" />
                  Subir foto desde mi dispositivo
                  <input type="file" accept="image/*" onChange={handleCoverUpload} className="sr-only" />
                </label>
                <div>
                  <label htmlFor="cover-url" className={labelClass}>O pegar URL de imagen</label>
                  <input
                    id="cover-url"
                    type="url"
                    value={data.profile.coverImageUrl.startsWith('data:') ? '' : data.profile.coverImageUrl}
                    onChange={(e) => updateProfile('coverImageUrl', e.target.value)}
                    placeholder="https://..."
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
                Nuestras cifras del año
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { id: 'stat-days', label: 'Días juntos', key: 'daysTogether' as const },
                  { id: 'stat-dates', label: 'Citas', key: 'datesCount' as const },
                  { id: 'stat-hours', label: 'Horas hablando', key: 'hoursTalking' as const },
                  { id: 'stat-trips', label: 'Viajes', key: 'tripsCount' as const },
                  { id: 'stat-songs', label: 'Canciones', key: 'songsShared' as const },
                ].map((item) => (
                  <div key={item.id}>
                    <label htmlFor={item.id} className={labelClass}>{item.label}</label>
                    <input
                      id={item.id}
                      type="number"
                      min={0}
                      value={data.stats[item.key]}
                      onChange={(e) => updateStats(item.key, Math.max(0, Number(e.target.value) || 0))}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                ))}
                <div className="col-span-2">
                  <label htmlFor="stat-phrase" className={labelClass}>Frase favorita del año</label>
                  <input
                    id="stat-phrase"
                    type="text"
                    value={data.stats.favoritePhrase}
                    onChange={(e) => updateStats('favoritePhrase', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Reasons Quick Manager */}
            <section className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
                Lo que más amé de ti ({data.reasons.length})
              </h2>
              <ul className="mt-4 space-y-2.5">
                {data.reasons.map((reason) => (
                  <li
                    key={reason.id}
                    className="flex items-start justify-between gap-3 rounded-xl bg-[#0c0a0b] p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#f7f1eb]">{reason.title}</p>
                      <p className="mt-0.5 text-xs text-[#b9a9a4]">{reason.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          reasons: data.reasons.filter((r) => r.id !== reason.id),
                        })
                      }
                      aria-label={`Eliminar razón ${reason.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#b9a9a4] hover:bg-white/10 hover:text-[#e14d6a]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddReason} className="mt-4 space-y-3 border-t border-white/10 pt-4">
                <input
                  type="text"
                  aria-label="Título de la razón"
                  placeholder="Título (ej. Tu paciencia)"
                  value={reasonForm.title}
                  onChange={(e) => setReasonForm((p) => ({ ...p, title: e.target.value }))}
                  className={inputClass}
                />
                <input
                  type="text"
                  aria-label="Detalle de la razón"
                  placeholder="Detalle breve"
                  value={reasonForm.detail}
                  onChange={(e) => setReasonForm((p) => ({ ...p, detail: e.target.value }))}
                  className={inputClass}
                />
                {reasonError && <p className="text-xs text-[#e14d6a]">{reasonError}</p>}
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-medium text-[#f7f1eb] hover:bg-white/15"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar razón
                </button>
              </form>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Momentos */}
      {tab === 'momentos' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleAddMoment}
            className="rounded-2xl border border-white/10 bg-[#151113] p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Agregar nuevo momento
            </h2>
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="m-title" className={labelClass}>Título del recuerdo *</label>
                <input
                  id="m-title"
                  type="text"
                  placeholder="Ej. Cena bajo la lluvia"
                  value={momentForm.title}
                  onChange={(e) => {
                    setMomentForm((p) => ({ ...p, title: e.target.value }));
                    setMomentError('');
                  }}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="m-date" className={labelClass}>Fecha *</label>
                  <input
                    id="m-date"
                    type="text"
                    placeholder="Ej. 15 de agosto"
                    value={momentForm.dateLabel}
                    onChange={(e) => setMomentForm((p) => ({ ...p, dateLabel: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="m-chapter" className={labelClass}>Capítulo</label>
                  <input
                    id="m-chapter"
                    type="text"
                    placeholder="Ej. Verano"
                    value={momentForm.chapter}
                    onChange={(e) => setMomentForm((p) => ({ ...p, chapter: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="m-location" className={labelClass}>Lugar</label>
                <input
                  id="m-location"
                  type="text"
                  placeholder="Ej. Parque del Retiro"
                  value={momentForm.location}
                  onChange={(e) => setMomentForm((p) => ({ ...p, location: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="m-desc" className={labelClass}>Historia / dedicatoria *</label>
                <textarea
                  id="m-desc"
                  rows={3}
                  placeholder="Cuenta qué hizo especial este instante..."
                  value={momentForm.description}
                  onChange={(e) => setMomentForm((p) => ({ ...p, description: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="m-song" className={labelClass}>Canción asociada</label>
                <select
                  id="m-song"
                  value={momentForm.songId}
                  onChange={(e) => setMomentForm((p) => ({ ...p, songId: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">Ninguna en particular</option>
                  {data.songs.map((song) => (
                    <option key={song.id} value={song.id}>
                      {song.title} — {song.artist}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2.5">
                <label className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c0a0b] px-4 text-sm text-[#f7f1eb] hover:border-[#dfb479]">
                  <Upload className="h-4 w-4 text-[#dfb479]" />
                  Subir fotografía
                  <input type="file" accept="image/*" onChange={handleMomentImageUpload} className="sr-only" />
                </label>
                <input
                  type="url"
                  placeholder="O pega URL de la foto (https://...)"
                  value={momentForm.imageUrl.startsWith('data:') ? '' : momentForm.imageUrl}
                  onChange={(e) => setMomentForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className={inputClass}
                />
                {momentForm.imageUrl && (
                  <div className="aspect-[16/10] overflow-hidden rounded-xl border border-white/10">
                    <SmartImage src={momentForm.imageUrl} alt="Vista previa" className="h-full w-full" />
                  </div>
                )}
              </div>

              {momentError && (
                <p role="alert" className="text-xs text-[#e14d6a]">
                  {momentError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
              >
                <Plus className="h-4 w-4" />
                Guardar momento
              </button>
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Lista de momentos ({data.moments.length})
            </h2>
            {data.moments.length === 0 ? (
              <p className="rounded-2xl bg-[#151113] p-6 text-sm text-[#b9a9a4]">
                No hay momentos todavía. Añade el primero con el formulario.
              </p>
            ) : (
              data.moments.map((moment, idx) => (
                <div
                  key={moment.id}
                  className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#151113] p-4 sm:flex-row sm:items-center"
                >
                  <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:w-32">
                    <SmartImage src={moment.imageUrl} alt={moment.title} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#dfb479]">
                      {moment.chapter} · {moment.dateLabel} · {moment.location}
                    </p>
                    <h3 className="font-display mt-1 text-lg font-medium text-[#f7f1eb]">
                      {moment.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#b9a9a4]">
                      {moment.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        onChange({ ...data, moments: reorderItems(data.moments, idx, idx - 1) })
                      }
                      aria-label={`Subir ${moment.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:text-[#f7f1eb] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.moments.length - 1}
                      onClick={() =>
                        onChange({ ...data, moments: reorderItems(data.moments, idx, idx + 1) })
                      }
                      aria-label={`Bajar ${moment.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:text-[#f7f1eb] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          moments: data.moments.filter((m) => m.id !== moment.id),
                        })
                      }
                      aria-label={`Eliminar momento ${moment.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:border-[#e14d6a]/40 hover:text-[#e14d6a]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Playlist */}
      {tab === 'playlist' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleAddSong}
            className="rounded-2xl border border-white/10 bg-[#151113] p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Agregar canción
            </h2>
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="s-title" className={labelClass}>Título *</label>
                <input
                  id="s-title"
                  type="text"
                  placeholder="Ej. Nuestra canción"
                  value={songForm.title}
                  onChange={(e) => {
                    setSongForm((p) => ({ ...p, title: e.target.value }));
                    setSongError('');
                  }}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="s-artist" className={labelClass}>Artista / nota *</label>
                  <input
                    id="s-artist"
                    type="text"
                    placeholder="Ej. Artista"
                    value={songForm.artist}
                    onChange={(e) => setSongForm((p) => ({ ...p, artist: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="s-duration" className={labelClass}>Duración (seg)</label>
                  <input
                    id="s-duration"
                    type="number"
                    min={15}
                    max={900}
                    value={songForm.durationSec}
                    onChange={(e) =>
                      setSongForm((p) => ({ ...p, durationSec: Number(e.target.value) || 180 }))
                    }
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="s-note" className={labelClass}>¿Por qué es especial?</label>
                <input
                  id="s-note"
                  type="text"
                  placeholder="Ej. La escuchamos rumbo a la playa"
                  value={songForm.albumOrNote}
                  onChange={(e) => setSongForm((p) => ({ ...p, albumOrNote: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="s-quote" className={labelClass}>Frase o verso favorito</label>
                <input
                  id="s-quote"
                  type="text"
                  placeholder="Una línea que te recuerde a ella"
                  value={songForm.lyricQuote}
                  onChange={(e) => setSongForm((p) => ({ ...p, lyricQuote: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="s-preset" className={labelClass}>Melodía ambiental integrada</label>
                <select
                  id="s-preset"
                  value={songForm.presetId}
                  onChange={(e) =>
                    setSongForm((p) => ({ ...p, presetId: e.target.value as AudioPresetId }))
                  }
                  className={inputClass}
                >
                  {AUDIO_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label} — {preset.mood}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2.5">
                <label className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c0a0b] px-4 text-sm text-[#f7f1eb] hover:border-[#dfb479]">
                  <Upload className="h-4 w-4 text-[#dfb479]" />
                  Subir MP3 opcional (máx. 1.8 MB)
                  <input type="file" accept="audio/*" onChange={handleSongAudioUpload} className="sr-only" />
                </label>
                <input
                  type="url"
                  aria-label="Enlace directo MP3 opcional"
                  placeholder="O enlace directo de audio (https://...mp3)"
                  value={songForm.customAudioUrl.startsWith('data:') ? '' : songForm.customAudioUrl}
                  onChange={(e) => setSongForm((p) => ({ ...p, customAudioUrl: e.target.value }))}
                  className={inputClass}
                />
                <input
                  type="url"
                  aria-label="Enlace de Spotify opcional"
                  placeholder="Enlace de referencia en Spotify (opcional)"
                  value={songForm.spotifyUrl}
                  onChange={(e) => setSongForm((p) => ({ ...p, spotifyUrl: e.target.value }))}
                  className={inputClass}
                />
              </div>
              {songError && (
                <p role="alert" className="text-xs text-[#e14d6a]">
                  {songError}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
              >
                <Plus className="h-4 w-4" />
                Añadir a la playlist
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Playlist de fondo ({data.songs.length})
            </h2>
            {data.songs.map((song, idx) => (
              <div
                key={song.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#151113] p-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="font-mono w-6 text-xs tabular-nums text-[#dfb479]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#f7f1eb]">{song.title}</p>
                    <p className="truncate text-xs text-[#b9a9a4]">
                      {song.artist} · {formatDuration(song.durationSec)} ·{' '}
                      {AUDIO_PRESETS.find((p) => p.id === song.presetId)?.label}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPlaySongById(song.id)}
                    aria-label={`Reproducir ${song.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#dfb479] hover:bg-white/10"
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() =>
                      onChange({ ...data, songs: reorderItems(data.songs, idx, idx - 1) })
                    }
                    aria-label={`Subir ${song.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:text-[#f7f1eb] disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...data, songs: data.songs.filter((s) => s.id !== song.id) })
                    }
                    aria-label={`Eliminar canción ${song.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:border-[#e14d6a]/40 hover:text-[#e14d6a]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Notificaciones personalizadas */}
      {tab === 'notificaciones' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleAddNotification}
            className="rounded-2xl border border-white/10 bg-[#151113] p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Crear notificación personalizada
            </h2>
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="n-kind" className={labelClass}>Tipo de aviso</label>
                <select
                  id="n-kind"
                  value={notifForm.kind}
                  onChange={(e) =>
                    setNotifForm((p) => ({ ...p, kind: e.target.value as 'lock' | 'teaser' }))
                  }
                  className={inputClass}
                >
                  <option value="teaser">Pista de cuenta regresiva (por días restantes)</option>
                  <option value="lock">Aviso de candado ("No hagas trampa")</option>
                </select>
              </div>
              {notifForm.kind === 'teaser' && (
                <div>
                  <label htmlFor="n-days" className={labelClass}>
                    Se abre cuando falten (días o menos)
                  </label>
                  <input
                    id="n-days"
                    type="number"
                    min={0}
                    max={365}
                    value={notifForm.daysBeforeUnlock}
                    onChange={(e) =>
                      setNotifForm((p) => ({ ...p, daysBeforeUnlock: Number(e.target.value) }))
                    }
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              )}
              <div>
                <label htmlFor="n-title" className={labelClass}>Título *</label>
                <input
                  id="n-title"
                  type="text"
                  placeholder="Ej. Pista especial"
                  value={notifForm.title}
                  onChange={(e) => {
                    setNotifForm((p) => ({ ...p, title: e.target.value }));
                    setNotifError('');
                  }}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="n-message" className={labelClass}>Mensaje *</label>
                <textarea
                  id="n-message"
                  rows={3}
                  placeholder="Escribe el mensaje romántico que aparecerá..."
                  value={notifForm.message}
                  onChange={(e) => setNotifForm((p) => ({ ...p, message: e.target.value }))}
                  className={inputClass}
                />
              </div>
              {notifError && (
                <p role="alert" className="text-xs text-[#e14d6a]">
                  {notifError}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
              >
                <Plus className="h-4 w-4" />
                Guardar notificación
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
              Mensajes programados ({data.notifications.length})
            </h2>
            {data.notifications.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#151113] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#dfb479]">
                    {item.kind === 'lock'
                      ? 'Aviso de candado'
                      : `Pista · faltando ${item.daysBeforeUnlock} días`}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#f7f1eb]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#b9a9a4]">{item.message}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onNotify(item.title, item.message, 'romantic')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-[#f7f1eb] hover:bg-white/10"
                  >
                    <Bell className="h-3.5 w-3.5 text-[#dfb479]" />
                    Probar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        notifications: data.notifications.filter((n) => n.id !== item.id),
                      })
                    }
                    aria-label={`Eliminar notificación ${item.title}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#b9a9a4] hover:border-[#e14d6a]/40 hover:text-[#e14d6a]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Respaldo */}
      {tab === 'respaldo' && (
        <div className="mt-8 space-y-6">
          {/* Cloud Persistence (Firestore) */}
          <div className="rounded-2xl border border-[#dfb479]/30 bg-[#181316] p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2 text-[#dfb479]">
                  <Cloud className="h-5 w-5" />
                  <span className="text-xs font-medium tracking-wide uppercase">
                    Nube · Firebase Firestore
                  </span>
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#f7f1eb]">
                  Guardar para siempre en la nube
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b9a9a4]">
                  Sube tus recuerdos, fotos y canciones a Firestore para que nunca se borren cuando
                  Render apague o reinicie el servicio y se vean actualizados desde cualquier
                  teléfono o computadora.
                </p>
              </div>
              {cloudSyncState === 'synced' && cloudExists && (
                <span className="shrink-0 text-xs font-medium text-[#7fd1a0]">
                  Sincronizado en la nube
                </span>
              )}
              {cloudSyncState === 'syncing' && (
                <span className="shrink-0 text-xs font-medium text-[#dfb479]">
                  Guardando en la nube...
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!cloudUserEmail ? (
                <button
                  type="button"
                  onClick={onCloudSignIn}
                  data-testid="cloud-signin-btn"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
                >
                  <LogIn className="h-4 w-4" />
                  Conectar con Google
                </button>
              ) : (
                <>
                  {cloudUserIsOwner && (
                    <button
                      type="button"
                      onClick={onCloudSyncNow}
                      disabled={cloudSyncState === 'syncing'}
                      data-testid="cloud-sync-btn"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e14d6a] px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${cloudSyncState === 'syncing' ? 'animate-spin' : ''}`}
                      />
                      {cloudExists ? 'Sincronizar ahora' : 'Subir respaldo a la nube'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onCloudSignOut}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 px-4 text-sm text-[#f7f1eb] hover:bg-white/[0.06]"
                  >
                    <LogOut className="h-4 w-4 text-[#b9a9a4]" />
                    Cerrar sesión
                  </button>
                  <span className="text-xs text-[#b9a9a4]">
                    Conectado como <span className="text-[#f7f1eb]">{cloudUserEmail}</span>
                  </span>
                </>
              )}
            </div>

            {cloudUserEmail && !cloudUserIsOwner && (
              <p className="mt-3 text-xs text-[#dfb479]">
                Este Wrapped en la nube ya pertenece a otra cuenta de Google. Puedes verlo y
                descargar tu copia JSON.
              </p>
            )}
            {cloudErrorMsg && (
              <p role="alert" className="mt-3 text-xs text-[#e14d6a]">
                {cloudErrorMsg}
              </p>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
                Exportar o importar respaldo
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#b9a9a4]">
                También conservas una copia local automática en este navegador (IndexedDB).
                Descarga un JSON cuando quieras tener un respaldo extra fuera de línea.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    exportWrappedBackup(data);
                    onNotify('Respaldo descargado', 'Se guardó el archivo JSON con tu Wrapped.', 'success');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-semibold text-[#f7f1eb] hover:bg-white/[0.06]"
                >
                  <Download className="h-4 w-4 text-[#dfb479]" />
                  Descargar JSON
                </button>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-medium text-[#f7f1eb] hover:bg-white/[0.06]">
                  <Upload className="h-4 w-4 text-[#dfb479]" />
                  Importar respaldo
                  <input type="file" accept="application/json" onChange={handleImportBackup} className="sr-only" />
                </label>
              </div>
              {backupError && <p className="mt-3 text-xs text-[#e14d6a]">{backupError}</p>}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#151113] p-6">
              <h2 className="font-display text-xl font-semibold text-[#f7f1eb]">
                Restaurar respaldo guardado
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#b9a9a4]">
                Vuelve a cargar las fotos, canciones, estadísticas y pistas del respaldo de Jose y
                Jonatceli guardado en la app.
              </p>
              <button
                type="button"
                onClick={onResetDefaults}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-medium text-[#f7f1eb] hover:border-[#e14d6a]/50 hover:text-[#e14d6a]"
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar respaldo inicial
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
