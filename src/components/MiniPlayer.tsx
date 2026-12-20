import { useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Disc3,
  ExternalLink,
} from 'lucide-react';
import type { SongItem } from '../types/wrapped';
import { formatDuration } from '../utils/wrappedLogic';

interface MiniPlayerProps {
  songs: SongItem[];
  currentIndex: number;
  isPlaying: boolean;
  isMuted: boolean;
  elapsedSec: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectSong: (index: number) => void;
  onToggleMute: () => void;
  onSeek: (sec: number) => void;
}

export function MiniPlayer({
  songs,
  currentIndex,
  isPlaying,
  isMuted,
  elapsedSec,
  onTogglePlay,
  onPrev,
  onNext,
  onSelectSong,
  onToggleMute,
  onSeek,
}: MiniPlayerProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const track = songs[currentIndex];
  if (!track) return null;

  const progress = Math.min(100, Math.max(0, (elapsedSec / Math.max(1, track.durationSec)) * 100));

  return (
    <div className="fixed inset-x-0 bottom-0 z-40">
      {drawerOpen && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 -z-10 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Playlist de fondo"
            className="animate-toast-in mx-auto max-h-[55vh] max-w-2xl overflow-y-auto rounded-t-2xl border border-b-0 border-white/15 bg-[#151113]/98 p-5 shadow-2xl"
          >
          <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#f7f1eb]">
                Nuestra playlist
              </h2>
              <p className="text-xs text-[#b9a9a4]">
                {songs.length} canciones · Melodías ambientales integradas y audio propio
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Cerrar playlist"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[#b9a9a4] transition-colors hover:bg-white/5 hover:text-[#f7f1eb]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <ul className="divide-y divide-white/5">
            {songs.map((song, idx) => {
              const active = idx === currentIndex;
              return (
                <li key={song.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSong(idx)}
                    className={`flex w-full items-center justify-between gap-4 rounded-lg px-2 py-3 text-left transition-colors ${
                      active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-mono w-5 shrink-0 text-xs tabular-nums text-[#b9a9a4]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            active ? 'text-[#e14d6a]' : 'text-[#f7f1eb]'
                          }`}
                        >
                          {song.title}
                        </p>
                        <p className="truncate text-xs text-[#b9a9a4]">
                          {song.artist} · {song.albumOrNote}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {active && isPlaying && (
                        <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
                          <span className="eq-bar-1 h-3 w-0.5 rounded-full bg-[#e14d6a]" />
                          <span className="eq-bar-2 h-3 w-0.5 rounded-full bg-[#dfb479]" />
                          <span className="eq-bar-3 h-3 w-0.5 rounded-full bg-[#e14d6a]" />
                        </span>
                      )}
                      <span className="font-mono text-xs tabular-nums text-[#b9a9a4]">
                        {formatDuration(song.durationSec)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          {track.spotifyUrl && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <a
                href={track.spotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#dfb479] hover:underline"
              >
                Abrir referencia en Spotify <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
        </>
      )}

      {/* Compact single-row bar strictly within 15% mobile height */}
      <div className="border-t border-white/10 bg-[#0f0c0e]/95 backdrop-blur-lg">
        {/* Progress bar at top edge */}
        <div
          role="progressbar"
          aria-label="Progreso de la canción"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative h-1 w-full cursor-pointer bg-white/10"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
            onSeek(Math.round(ratio * track.durationSec));
          }}
        >
          <div
            className="h-full bg-gradient-to-r from-[#e14d6a] to-[#dfb479] transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1c1518]"
              style={{
                backgroundImage: `radial-gradient(circle at center, ${track.accentColor}44 0%, #161113 70%)`,
              }}
            >
              <Disc3
                className={`h-5 w-5 text-[#f7f1eb] ${isPlaying ? 'animate-vinyl' : ''}`}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#f7f1eb]">{track.title}</p>
              <p className="truncate text-xs text-[#b9a9a4]">{track.artist}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Canción anterior"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#b9a9a4] transition-colors hover:bg-white/5 hover:text-[#f7f1eb]"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar música' : 'Reproducir música'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f7f1eb] text-[#0c0a0b] transition-transform hover:scale-105 active:scale-95"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Siguiente canción"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#b9a9a4] transition-colors hover:bg-white/5 hover:text-[#f7f1eb]"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden flex-1 items-center justify-end gap-3 sm:flex">
            <span className="font-mono text-xs tabular-nums text-[#b9a9a4]">
              {formatDuration(elapsedSec)} / {formatDuration(track.durationSec)}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar música'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#b9a9a4] transition-colors hover:bg-white/5 hover:text-[#f7f1eb]"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-label={drawerOpen ? 'Ocultar playlist' : 'Ver playlist'}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 px-3 text-xs font-medium text-[#f7f1eb] transition-colors hover:bg-white/5"
            >
              Playlist
              {drawerOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            aria-label="Abrir lista de canciones"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#f7f1eb] sm:hidden"
          >
            {drawerOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
