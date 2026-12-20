import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  ExternalLink,
  Heart,
  Pause,
  Play,
  RotateCcw,
  X,
  Grid2x2,
} from 'lucide-react';
import type { StorySlide, WrappedData } from '../types/wrapped';
import { buildWrappedSlides, formatDuration } from '../utils/wrappedLogic';
import { SmartImage } from './SmartImage';

interface WrappedStoryProps {
  data: WrappedData;
  isPreview: boolean;
  activeSongId?: string;
  isMusicPlaying: boolean;
  onPlaySongById: (songId: string) => void;
  onClose: () => void;
  onOpenAlbum: () => void;
  onTriggerBurst: () => void;
}

const SLIDE_DURATION_MS = 8500;

export function WrappedStory({
  data,
  isPreview,
  activeSongId,
  isMusicPlaying,
  onPlaySongById,
  onClose,
  onOpenAlbum,
  onTriggerBurst,
}: WrappedStoryProps) {
  const slides: StorySlide[] = buildWrappedSlides(data);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const safeIndex = Math.min(index, Math.max(0, slides.length - 1));
  const current = slides[safeIndex];

  useEffect(() => {
    setProgress(0);
    if (current?.kind === 'letter') {
      onTriggerBurst();
    }
  }, [safeIndex, current?.kind, onTriggerBurst]);

  useEffect(() => {
    if (paused) return;
    const stepMs = 80;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (stepMs / SLIDE_DURATION_MS) * 100;
        if (next >= 100) {
          if (safeIndex < slides.length - 1) {
            setIndex((curr) => Math.min(slides.length - 1, curr + 1));
            return 0;
          }
          setPaused(true);
          return 100;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [paused, safeIndex, slides.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slides.length, onClose]);

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(slides.length - 1, i + 1));
  const restart = () => {
    setIndex(0);
    setProgress(0);
    setPaused(false);
    onTriggerBurst();
  };

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col bg-[#0c0a0b] pb-16 text-[#f7f1eb]"
      role="region"
      aria-label="Historia interactiva Nuestro Wrapped"
      data-testid="wrapped-story"
    >
      {/* Top Story Progress Bars & Controls */}
      <div className="mx-auto w-full max-w-4xl px-4 pt-4 sm:px-6">
        <div className="flex gap-1.5" role="tablist" aria-label="Capítulos del Wrapped">
          {slides.map((slide, idx) => {
            const width = idx < safeIndex ? 100 : idx === safeIndex ? progress : 0;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Ir al capítulo ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className="h-2 flex-1 py-0.5 focus-visible:outline-none"
              >
                <span className="block h-1 w-full overflow-hidden rounded-full bg-white/15">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-[#e14d6a] to-[#dfb479] transition-[width] duration-100"
                    style={{ width: `${width}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#b9a9a4]">
            <span className="text-[#f7f1eb]">{data.profile.partnerName} &amp; {data.profile.creatorName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {safeIndex + 1}/{slides.length}
            </span>
            {isPreview && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#dfb479]">Vista previa del creador</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Reanudar historia' : 'Pausar historia'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#f7f1eb] transition-colors hover:bg-white/10"
            >
              {paused ? <Play className="ml-0.5 h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Salir del Wrapped"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#f7f1eb] transition-colors hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Story Stage */}
      <div className="relative mx-auto flex w-full max-w-4xl flex-1 items-center justify-center overflow-y-auto px-4 py-6 sm:px-6">
        <div
          key={current.id}
          className="animate-soft-rise relative w-full rounded-3xl border border-white/10 bg-[#151113] p-6 shadow-2xl sm:p-10"
        >
          {current.kind === 'cover' && (
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-sm text-[#dfb479]">{current.kicker}</p>
                <h1 className="font-display mt-3 text-balance text-4xl leading-[1.05] font-semibold sm:text-5xl">
                  {current.title}
                </h1>
                <p className="mt-4 text-lg text-[#b9a9a4]">{current.subtitle}</p>
                <p className="mt-5 max-w-md text-sm leading-relaxed text-[#b9a9a4]">
                  Respira hondo, dale play a nuestra música y acompaña cada capítulo de lo que
                  vivimos este año.
                </p>
                <button
                  type="button"
                  onClick={goNext}
                  className="mt-7 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e14d6a] px-6 py-2.5 text-sm font-semibold text-[#f7f1eb] transition-transform hover:bg-[#ec5d78] active:scale-[0.98]"
                >
                  Comenzar recorrido
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="md:col-span-5">
                <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
                  <SmartImage
                    src={current.imageUrl}
                    alt={current.title}
                    className="h-full w-full"
                    imgClassName="animate-ken-burns h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {current.kind === 'stats' && (
            <div>
              <p className="text-sm text-[#dfb479]">{current.kicker}</p>
              <h2 className="font-display mt-2 max-w-xl text-balance text-3xl font-semibold sm:text-4xl">
                {current.title}
              </h2>

              <div className="mt-8 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Días juntos', value: String(current.stats.daysTogether) },
                  { label: 'Citas inolvidables', value: String(current.stats.datesCount) },
                  { label: 'Horas hablando', value: `${current.stats.hoursTalking} h` },
                  { label: 'Viajes y escapadas', value: String(current.stats.tripsCount) },
                  { label: 'Canciones compartidas', value: String(current.stats.songsShared) },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-[#1c1619] p-5">
                    <p className="font-mono text-4xl font-semibold tabular-nums text-[#f7f1eb]">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-sm text-[#b9a9a4]">{stat.label}</p>
                  </div>
                ))}
                <div className="flex flex-col justify-center rounded-2xl bg-[#201418] p-5">
                  <p className="text-xs text-[#dfb479]">Nuestra frase del año</p>
                  <p className="font-display mt-2 text-lg italic text-[#f7f1eb]">
                    “{current.stats.favoritePhrase}”
                  </p>
                </div>
              </div>
            </div>
          )}

          {current.kind === 'top-song' && (
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="flex justify-center md:col-span-5">
                <div
                  className="flex h-56 w-56 items-center justify-center rounded-full border border-white/15 bg-[#0c0a0b] shadow-2xl sm:h-64 sm:w-64"
                  style={{
                    backgroundImage: `radial-gradient(circle at center, ${current.song.accentColor}55 0%, #140f12 42%, #0a0809 100%)`,
                  }}
                >
                  <Disc3
                    className={`h-32 w-32 text-[#f7f1eb]/90 sm:h-36 sm:w-36 ${
                      isMusicPlaying && activeSongId === current.song.id ? 'animate-vinyl' : ''
                    }`}
                  />
                </div>
              </div>
              <div className="md:col-span-7">
                <p className="text-sm text-[#dfb479]">{current.kicker}</p>
                <h2 className="font-display mt-2 text-3xl font-semibold sm:text-4xl">
                  {current.song.title}
                </h2>
                <p className="mt-1 text-base text-[#b9a9a4]">
                  {current.song.artist} · {current.song.albumOrNote}
                </p>
                <blockquote className="font-display mt-6 text-xl leading-relaxed italic text-[#f7f1eb]/95">
                  “{current.song.lyricQuote}”
                </blockquote>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onPlaySongById(current.song.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e14d6a] px-6 py-2.5 text-sm font-semibold text-[#f7f1eb] transition-colors hover:bg-[#ec5d78]"
                  >
                    <Play className="h-4 w-4" />
                    Escuchar ahora
                  </button>
                  {current.song.spotifyUrl && (
                    <a
                      href={current.song.spotifyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#dfb479] underline decoration-[#dfb479]/40 underline-offset-4 hover:decoration-[#dfb479]"
                    >
                      Abrir en Spotify
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {current.kind === 'moment' && (
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-6">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
                  <SmartImage
                    src={current.moment.imageUrl}
                    alt={current.moment.title}
                    className="h-full w-full"
                    imgClassName="animate-ken-burns h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="md:col-span-6">
                <p className="text-sm text-[#dfb479]">
                  {current.moment.chapter}
                  <span aria-hidden="true" className="mx-2 text-white/25">
                    ·
                  </span>
                  {current.moment.dateLabel}
                </p>
                <h2 className="font-display mt-3 text-balance text-3xl font-semibold sm:text-4xl">
                  {current.moment.title}
                </h2>
                <p className="mt-2 text-sm text-[#b9a9a4]">{current.moment.location}</p>
                <p className="mt-5 text-base leading-relaxed text-[#f7f1eb]/90">
                  {current.moment.description}
                </p>
                {current.moment.songId && (
                  <button
                    type="button"
                    onClick={() => onPlaySongById(current.moment.songId!)}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#dfb479] underline decoration-[#dfb479]/40 underline-offset-4 hover:decoration-[#dfb479]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Poner la canción de este recuerdo
                  </button>
                )}
              </div>
            </div>
          )}

          {current.kind === 'reasons' && (
            <div>
              <p className="text-sm text-[#dfb479]">{current.kicker}</p>
              <h2 className="font-display mt-2 max-w-2xl text-balance text-3xl font-semibold sm:text-4xl">
                {current.title}
              </h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {current.reasons.map((reason, idx) => (
                  <div key={reason.id} className="rounded-2xl bg-[#1c1619] p-5">
                    <span className="font-mono text-xs tabular-nums text-[#e14d6a]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-display mt-2 text-xl font-medium text-[#f7f1eb]">
                      {reason.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#b9a9a4]">{reason.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {current.kind === 'playlist' && (
            <div>
              <p className="text-sm text-[#dfb479]">{current.kicker}</p>
              <h2 className="font-display mt-2 text-balance text-3xl font-semibold sm:text-4xl">
                {current.title}
              </h2>
              <ul className="mt-7 divide-y divide-white/10">
                {current.songs.map((song, idx) => {
                  const active = activeSongId === song.id;
                  return (
                    <li key={song.id} className="flex items-center justify-between gap-3 py-4 transition-colors hover:bg-white/[0.03]">
                      <button
                        type="button"
                        onClick={() => onPlaySongById(song.id)}
                        className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <span className="font-mono w-6 text-lg font-semibold tabular-nums text-[#dfb479]">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-base font-medium ${
                                active ? 'text-[#e14d6a]' : 'text-[#f7f1eb]'
                              }`}
                            >
                              {song.title}
                            </p>
                            <p className="truncate text-sm text-[#b9a9a4]">
                              {song.artist} · {song.albumOrNote}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono shrink-0 text-xs tabular-nums text-[#b9a9a4]">
                          {formatDuration(song.durationSec)}
                        </span>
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
            </div>
          )}

          {current.kind === 'teasers' && (
            <div>
              <p className="text-sm text-[#dfb479]">{current.kicker}</p>
              <h2 className="font-display mt-2 text-balance text-3xl font-semibold sm:text-4xl">
                {current.title}
              </h2>
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                {current.teasers.map((teaser) => (
                  <div key={teaser.id} className="rounded-2xl bg-[#1c1619] p-5">
                    <p className="text-xs text-[#dfb479]">{teaser.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#f7f1eb]/90">
                      {teaser.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {current.kind === 'letter' && (
            <div className="mx-auto max-w-2xl text-center">
              <Heart className="mx-auto h-7 w-7 fill-[#e14d6a] text-[#e14d6a]" />
              <p className="mt-4 text-sm text-[#dfb479]">{current.kicker}</p>
              <h2 className="font-display mt-2 text-balance text-3xl font-semibold sm:text-5xl">
                {current.title}
              </h2>
              <div className="mt-7 space-y-4 text-left text-base leading-relaxed whitespace-pre-line text-[#f7f1eb]/90 sm:text-center">
                {current.body}
              </div>
              <p className="font-display mt-8 text-xl italic text-[#dfb479]">{current.signoff}</p>
              <p className="mt-1 text-sm text-[#b9a9a4]">— {current.creatorName}</p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#e14d6a] px-5 py-2.5 text-sm font-semibold text-[#f7f1eb] hover:bg-[#ec5d78]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Ver de nuevo
                </button>
                <button
                  type="button"
                  onClick={onOpenAlbum}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-[#f7f1eb] hover:bg-white/[0.06]"
                >
                  <Grid2x2 className="h-4 w-4" />
                  Explorar álbum completo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Prev/Next Navigation */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 pb-3 sm:px-6">
        <button
          type="button"
          onClick={goPrev}
          disabled={safeIndex === 0}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 px-4 text-sm text-[#f7f1eb] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
          Anterior
        </button>
        <p className="hidden text-xs text-[#b9a9a4] sm:block">
          Usa las flechas del teclado o barra espaciadora para pausar
        </p>
        <button
          type="button"
          onClick={goNext}
          disabled={safeIndex === slides.length - 1}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 px-4 text-sm text-[#f7f1eb] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
        >
          Siguiente
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
