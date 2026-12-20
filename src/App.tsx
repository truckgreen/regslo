import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppView, CustomNotification, ToastMessage, WrappedData } from './types/wrapped';
import { getCountdownState, getLockMessage } from './utils/wrappedLogic';
import {
  loadWrappedData,
  resetWrappedData,
  saveWrappedData,
  triggerBrowserNotification,
} from './utils/storage';
import { RomanticAudioEngine } from './utils/audioEngine';
import { RomanticCanvas } from './components/RomanticCanvas';
import { TopBar } from './components/TopBar';
import { CountdownVault } from './components/CountdownVault';
import { WrappedStory } from './components/WrappedStory';
import { AlbumGallery } from './components/AlbumGallery';
import { StudioEditor } from './components/StudioEditor';
import { MiniPlayer } from './components/MiniPlayer';
import { ToastStack } from './components/ToastStack';
import { PinGateModal } from './components/PinGateModal';
import { createDefaultWrapped } from './data/defaultWrapped';

export default function App() {
  const [data, setData] = useState<WrappedData>(() => createDefaultWrapped());
  const [dataLoaded, setDataLoaded] = useState(false);
  const [view, setView] = useState<AppView>('vault');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isCreatorPreview, setIsCreatorPreview] = useState(false);

  // Audio player state
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Interactions & notifications
  const [lockAttempts, setLockAttempts] = useState(0);
  const [lockShakeKey, setLockShakeKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [studioUnlockedForSession, setStudioUnlockedForSession] = useState(false);

  const audioEngineRef = useRef<RomanticAudioEngine | null>(null);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);

  const countdown = useMemo(
    () => getCountdownState(nowMs, data.profile.unlockDateIso),
    [nowMs, data.profile.unlockDateIso],
  );

  const safeSongIndex = data.songs.length > 0 ? currentSongIndex % data.songs.length : 0;
  const activeSong = data.songs[safeSongIndex];

  // Live 1s countdown clock
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Load the shared server copy once, then keep it synchronized across browsers.
  useEffect(() => {
    let active = true;
    void loadWrappedData().then((sharedData) => {
      if (active) {
        setData(sharedData);
        setDataLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dataLoaded) return;
    const id = window.setInterval(() => {
      void loadWrappedData().then((sharedData) => {
        setData((current) => {
          if (JSON.stringify(current) === JSON.stringify(sharedData)) return current;
          return sharedData;
        });
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, [dataLoaded]);

  // Persist changes to the shared server copy.
  useEffect(() => {
    if (dataLoaded) void saveWrappedData(data);
  }, [data, dataLoaded]);

  // Toast helper
  const pushToast = useCallback(
    (title: string, message: string, tone: ToastMessage['tone'] = 'romantic') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5200);
    },
    [],
  );

  const triggerBurst = useCallback(() => {
    setBurstKey((k) => k + 1);
  }, []);

  // Audio playback lifecycle (supports both Web Audio ambient synth and custom audio URL/data URI)
  useEffect(() => {
    if (!audioEngineRef.current) {
      audioEngineRef.current = new RomanticAudioEngine();
    }
    const engine = audioEngineRef.current;
    return () => {
      engine.destroy();
      audioEngineRef.current = null;
      if (customAudioRef.current) {
        customAudioRef.current.pause();
        customAudioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const engine = audioEngineRef.current;
    if (customAudioRef.current) {
      customAudioRef.current.muted = isMuted;
    }
    if (engine) {
      engine.setMuted(isMuted);
    }
  }, [isMuted]);

  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine || !activeSong) return;

    if (customAudioRef.current) {
      customAudioRef.current.pause();
      customAudioRef.current = null;
    }

    if (!isPlaying) {
      engine.stop();
      return;
    }

    if (activeSong.customAudioUrl) {
      engine.stop();
      const audio = new Audio(activeSong.customAudioUrl);
      audio.muted = isMuted;
      audio.onended = () => {
        setCurrentSongIndex((prev) => (prev + 1) % Math.max(1, data.songs.length));
        setElapsedSec(0);
      };
      customAudioRef.current = audio;
      audio.play().catch(() => {
        // Fallback smoothly to built-in ambient synth if browser blocks or remote URL fails
        engine.start(activeSong.presetId);
      });
    } else {
      engine.start(activeSong.presetId);
    }
  }, [isPlaying, activeSong?.id, activeSong?.customAudioUrl, activeSong?.presetId, data.songs.length, isMuted]);

  // Track elapsed playback timer & auto-advance
  useEffect(() => {
    if (!isPlaying || !activeSong) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= activeSong.durationSec) {
          setCurrentSongIndex((curr) => (curr + 1) % Math.max(1, data.songs.length));
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, activeSong, data.songs.length]);

  const handleSelectSong = (idx: number) => {
    setCurrentSongIndex(idx);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const handlePlaySongById = (songId: string) => {
    const idx = data.songs.findIndex((s) => s.id === songId);
    if (idx >= 0) {
      handleSelectSong(idx);
    }
  };

  const handleNavigate = (target: AppView) => {
    if (target === 'studio' && data.profile.editorPin.trim().length > 0 && !studioUnlockedForSession) {
      setPinPromptOpen(true);
      return;
    }
    setIsCreatorPreview(false);
    setView(target);
  };

  const handleAttemptUnlock = () => {
    if (countdown.isUnlocked) {
      setIsCreatorPreview(false);
      setView('story');
      triggerBurst();
      if (!isPlaying && data.songs.length > 0) {
        setIsPlaying(true);
      }
      return;
    }
    const lockMsg = getLockMessage(data.notifications, lockAttempts, countdown.unlockLabel);
    setLockAttempts((n) => n + 1);
    setLockShakeKey((k) => k + 1);
    triggerBurst();
    pushToast(lockMsg.title, lockMsg.message, 'romantic');
  };

  const handleRevealTeaser = (teaser: CustomNotification) => {
    const unlocked = countdown.isUnlocked || countdown.days <= teaser.daysBeforeUnlock;
    if (!unlocked) {
      pushToast(
        'Pista todavía cerrada',
        `Esta pista se abre cuando falten ${teaser.daysBeforeUnlock} días o menos para el 24.`,
        'info',
      );
      return;
    }
    triggerBurst();
    pushToast(teaser.title, teaser.message, 'romantic');
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !data.remindersEnabled;
    setData((prev) => ({ ...prev, remindersEnabled: nextEnabled }));
    if (nextEnabled) {
      const result = await triggerBrowserNotification(
        'Nuestro Wrapped · Recordatorio activo',
        `Te avisaremos cuando falte poco para el ${countdown.unlockLabel}.`,
      );
      if (result === 'sent') {
        pushToast('Avisos activados', 'Recibirás una notificación en este navegador.', 'success');
      } else {
        pushToast(
          'Avisos en pantalla activos',
          'Tu navegador bloqueó alertas externas, pero verás tus avisos románticos aquí mismo.',
          'info',
        );
      }
    } else {
      pushToast('Avisos pausados', 'Puedes volver a activarlos cuando quieras.', 'info');
    }
  };

  const handleLaunchPreview = () => {
    setIsCreatorPreview(true);
    setView('story');
    triggerBurst();
  };

  const handleResetDefaults = () => {
    void resetWrappedData().then((fresh) => {
      setData(fresh);
      setCurrentSongIndex(0);
      setElapsedSec(0);
      pushToast('Plantilla restaurada', 'Volviste a cargar los recuerdos de ejemplo.', 'info');
    });
  };

  const handleUpdateData = (next: WrappedData) => {
    setData(next);
    void saveWrappedData(next).then((saved) => {
      if (!saved) {
        pushToast(
          'No se pudo sincronizar',
          'Verifica la conexión con el servidor o reduce el tamaño de las fotos.',
          'warning',
        );
      }
    });
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0c0a0b] text-[#f7f1eb]">
      {/* Subtle atmospheric glow + grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(60rem 36rem at 15% -10%, rgba(225,77,106,0.14), transparent 60%), radial-gradient(50rem 30rem at 90% 10%, rgba(223,180,121,0.08), transparent 60%)',
        }}
      />
      <div aria-hidden="true" className="grain-overlay fixed inset-0 z-0" />

      {view !== 'studio' && <RomanticCanvas burstKey={burstKey} intense={view === 'story'} />}

      <div className="relative z-20 flex min-h-screen flex-col">
        {view !== 'story' && (
          <TopBar
            activeView={view}
            isUnlocked={countdown.isUnlocked}
            onNavigate={handleNavigate}
            onOpenWrapped={handleAttemptUnlock}
          />
        )}

        {view === 'vault' && (
          <CountdownVault
            data={data}
            countdown={countdown}
            isPlaying={isPlaying}
            onAttemptUnlock={handleAttemptUnlock}
            onRevealTeaser={handleRevealTeaser}
            onToggleReminders={() => void handleToggleReminders()}
            onToggleMusic={() => setIsPlaying((p) => !p)}
            onOpenStudio={() => handleNavigate('studio')}
            lockShakeKey={lockShakeKey}
          />
        )}

        {view === 'album' && (
          <AlbumGallery
            data={data}
            countdown={countdown}
            activeSongId={activeSong?.id}
            onPlaySongById={handlePlaySongById}
            onAttemptUnlock={handleAttemptUnlock}
          />
        )}

        {view === 'studio' && (
          <StudioEditor
            data={data}
            onChange={handleUpdateData}
            onLaunchPreview={handleLaunchPreview}
            onResetDefaults={handleResetDefaults}
            onPlaySongById={handlePlaySongById}
            onNotify={pushToast}
          />
        )}

        {view === 'story' && (
          <WrappedStory
            data={data}
            isPreview={isCreatorPreview}
            activeSongId={activeSong?.id}
            isMusicPlaying={isPlaying}
            onPlaySongById={handlePlaySongById}
            onClose={() => {
              setIsCreatorPreview(false);
              setView('vault');
            }}
            onOpenAlbum={() => {
              setIsCreatorPreview(false);
              setView('album');
            }}
            onTriggerBurst={triggerBurst}
          />
        )}
      </div>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />

      <MiniPlayer
        songs={data.songs}
        currentIndex={safeSongIndex}
        isPlaying={isPlaying}
        isMuted={isMuted}
        elapsedSec={elapsedSec}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onPrev={() => {
          setCurrentSongIndex((curr) => (curr - 1 + data.songs.length) % Math.max(1, data.songs.length));
          setElapsedSec(0);
        }}
        onNext={() => {
          setCurrentSongIndex((curr) => (curr + 1) % Math.max(1, data.songs.length));
          setElapsedSec(0);
        }}
        onSelectSong={handleSelectSong}
        onToggleMute={() => setIsMuted((m) => !m)}
        onSeek={(sec) => {
          setElapsedSec(sec);
          if (customAudioRef.current) {
            customAudioRef.current.currentTime = sec;
          }
        }}
      />

      {pinPromptOpen && (
        <PinGateModal
          expectedPin={data.profile.editorPin}
          onUnlock={() => {
            setPinPromptOpen(false);
            setStudioUnlockedForSession(true);
            setView('studio');
          }}
          onCancel={() => setPinPromptOpen(false)}
        />
      )}
    </div>
  );
}
