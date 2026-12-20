import { useState } from 'react';
import { ExternalLink, Lock, Play, X } from 'lucide-react';
import type { CountdownState, MomentItem, WrappedData } from '../types/wrapped';
import { formatDuration } from '../utils/wrappedLogic';
import { SmartImage } from './SmartImage';

interface AlbumGalleryProps {
  data: WrappedData;
  countdown: CountdownState;
  activeSongId?: string;
  onPlaySongById: (songId: string) => void;
  onAttemptUnlock: () => void;
}

export function AlbumGallery({
  data,
  countdown,
  activeSongId,
  onPlaySongById,
  onAttemptUnlock,
}: AlbumGalleryProps) {
  const [selectedMoment, setSelectedMoment] = useState<MomentItem | null>(null);

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-[#dfb479]">
            {countdown.isUnlocked ? `Álbum de ${data.profile.year}` : 'Vista protegida hasta el 24'}
          </p>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#f7f1eb] sm:text-5xl">
            Nuestros recuerdos y canciones
          </h1>
        </div>
        {!countdown.isUnlocked && (
          <button
            type="button"
            onClick={onAttemptUnlock}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-full border border-[#dfb479]/50 bg-[#1d171a] px-5 text-sm font-medium text-[#f7f1eb] transition-colors hover:border-[#dfb479]"
          >
            <Lock className="h-4 w-4 text-[#e14d6a]" />
            Se abre el {countdown.unlockLabel}
          </button>
        )}
      </div>

      {/* Bento Photo Gallery */}
      <section className="mt-10" aria-labelledby="photos-heading">
        <h2 id="photos-heading" className="font-display text-2xl font-semibold text-[#f7f1eb]">
          Momentos guardados ({data.moments.length})
        </h2>

        {data.moments.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-[#151113] p-8 text-center text-sm text-[#b9a9a4]">
            Aún no hay fotos en el álbum. Agrega tu primer recuerdo desde la pestaña Personalizar.
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.moments.map((moment, idx) => (
              <button
                key={moment.id}
                type="button"
                onClick={() => {
                  if (countdown.isUnlocked) {
                    setSelectedMoment(moment);
                  } else {
                    onAttemptUnlock();
                  }
                }}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151113] text-left transition-all hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] ${
                  idx === 0 ? 'lg:col-span-2' : ''
                }`}
              >
                <div className={`relative w-full overflow-hidden ${idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'}`}>
                  <SmartImage
                    src={moment.imageUrl}
                    alt={moment.title}
                    className="h-full w-full"
                    imgClassName={`h-full w-full object-cover transition-transform duration-500 ${
                      countdown.isUnlocked
                        ? 'group-hover:scale-105'
                        : 'scale-105 blur-md brightness-50'
                    }`}
                  />
                  {!countdown.isUnlocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c0a0b]/45 p-4 text-center">
                      <Lock className="mb-2 h-6 w-6 text-[#dfb479]" />
                      <span className="text-sm font-medium text-[#f7f1eb]">
                        Foto protegida hasta el 24
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs text-[#dfb479]">
                    {countdown.isUnlocked ? moment.chapter : 'Capítulo secreto'}
                    <span aria-hidden="true" className="mx-2 text-white/25">
                      ·
                    </span>
                    {moment.dateLabel}
                  </p>
                  <h3 className="font-display mt-1.5 text-xl font-medium text-[#f7f1eb]">
                    {countdown.isUnlocked ? moment.title : `Recuerdo #${idx + 1} por descubrir`}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-[#b9a9a4]">
                    {countdown.isUnlocked
                      ? moment.description
                      : 'Disponible cuando termine la cuenta regresiva.'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Soundtrack List */}
      <section className="mt-14 border-t border-white/10 pt-10" aria-labelledby="playlist-heading">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <h2 id="playlist-heading" className="font-display text-2xl font-semibold text-[#f7f1eb]">
            Nuestra playlist ({data.songs.length})
          </h2>
          <p className="text-sm text-[#b9a9a4]">
            La música sí está abierta para acompañarte durante la espera.
          </p>
        </div>

        <ul className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#151113] px-4 sm:px-6">
          {data.songs.map((song, idx) => {
            const active = song.id === activeSongId;
            return (
              <li key={song.id} className="flex items-center justify-between gap-3 py-4 transition-colors hover:bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => onPlaySongById(song.id)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="font-mono w-6 shrink-0 text-sm tabular-nums text-[#b9a9a4]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-base font-medium ${active ? 'text-[#e14d6a]' : 'text-[#f7f1eb]'}`}>
                        {song.title}
                      </p>
                      <p className="truncate text-sm text-[#b9a9a4]">
                        {song.artist} · {song.albumOrNote}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="font-mono text-xs tabular-nums text-[#b9a9a4]">
                      {formatDuration(song.durationSec)}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#f7f1eb]">
                      <Play className="ml-0.5 h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
                {song.spotifyUrl && (
                  <a
                    href={song.spotifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${song.title} en Spotify`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#dfb479] transition-colors hover:border-[#dfb479]/50 hover:bg-white/5"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Lightbox Modal */}
      {selectedMoment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedMoment.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedMoment(null)}
        >
          <div
            className="animate-toast-in relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#151113] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMoment(null)}
              aria-label="Cerrar foto"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-[#f7f1eb] backdrop-blur-md hover:bg-black/80"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="aspect-[16/10] w-full">
              <SmartImage src={selectedMoment.imageUrl} alt={selectedMoment.title} className="h-full w-full" />
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-xs text-[#dfb479]">
                {selectedMoment.chapter} · {selectedMoment.dateLabel} · {selectedMoment.location}
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#f7f1eb] sm:text-3xl">
                {selectedMoment.title}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[#b9a9a4]">
                {selectedMoment.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
