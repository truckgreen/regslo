import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppView, CustomNotification, ToastMessage, WrappedData } from './types/wrapped';
import {
  getCountdownState,
  getLockMessage,
  isDirectPlayableAudioUrl,
  isLegacyDemoData,
} from './utils/wrappedLogic';
import {
  fetchBundledBackup,
  hasStoredWrappedData,
  loadPersistentWrappedData,
  loadWrappedData,
  requestPersistentStorage,
  resetWrappedData,
  savePersistentWrappedData,
  triggerBrowserNotification,
} from './utils/storage';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { RomanticAudioEngine } from './utils/audioEngine';
import { auth, getQuotaUpgradeUrl, isQuotaExceededError } from './lib/firebase';
import {
  computeCloudHashes,
  loadWrappedFromCloud,
  saveWrappedToCloud,
  signInWithGoogle,
  signOutGoogle,
  type CloudSyncHashes,
} from './lib/cloudStorage';
import { RomanticCanvas } from './components/RomanticCanvas';
import { TopBar } from './components/TopBar';
import { CountdownVault } from './components/CountdownVault';
import { WrappedStory } from './components/WrappedStory';
import { AlbumGallery } from './components/AlbumGallery';
import { StudioEditor } from './components/StudioEditor';
import { MiniPlayer } from './components/MiniPlayer';
import { ToastStack } from './components/ToastStack';
import { PinGateModal } from './components/PinGateModal';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'error';

export default function App() {
  const [data, setData] = useState<WrappedData>(() => loadWrappedData());
  const [isHydratingBackup, setIsHydratingBackup] = useState(
    () => !hasStoredWrappedData(),
  );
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

  // Firebase Auth & Firestore sync state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudOwnerId, setCloudOwnerId] = useState<string | null>(null);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('idle');
  const [cloudErrorMsg, setCloudErrorMsg] = useState('');
  const lastCloudHashesRef = useRef<CloudSyncHashes | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);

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

  const hasLoadedRef = useRef(false);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate from Firestore first (latest cloud copy), then IndexedDB, then bundled backup
  useEffect(() => {
    if (!authReady) return;
    void requestPersistentStorage();
    let cancelled = false;

    const hydrate = async () => {
      try {
        const cloud = await loadWrappedFromCloud(authUser?.uid);
        if (cancelled) return;
        setCloudOwnerId(cloud.ownerId);
        if (cloud.exists && cloud.data) {
          // Preserve local PIN if viewer isn't signed in as owner
          const localStored = await loadPersistentWrappedData();
          const mergedPin =
            cloud.data.profile.editorPin || localStored?.profile.editorPin || '';
          const merged: WrappedData = {
            ...cloud.data,
            profile: { ...cloud.data.profile, editorPin: mergedPin },
          };
          setData(merged);
          lastCloudHashesRef.current = computeCloudHashes(merged);
          void savePersistentWrappedData(merged);
          setCloudSyncState('synced');
          hasLoadedRef.current = true;
          setIsHydratingBackup(false);
          return;
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('Cloud load unavailable, falling back to local backup.', err);
        }
      }

      const stored = await loadPersistentWrappedData();
      if (cancelled) return;

      if (stored && !isLegacyDemoData(stored)) {
        setData(stored);
        hasLoadedRef.current = true;
        setIsHydratingBackup(false);
        return;
      }

      const backup = await fetchBundledBackup();
      if (cancelled) return;

      if (backup) {
        setData(backup);
        void savePersistentWrappedData(backup);
      }
      hasLoadedRef.current = true;
      setIsHydratingBackup(false);
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
    // Run initial hydration once auth state is ready, and re-check private PIN if user signs in
  }, [authReady, authUser?.uid]);

  // Persist user changes to IndexedDB (+ localStorage mirror) after initial hydration completes
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    void savePersistentWrappedData(data);
  }, [data]);

  // Cleanup pending debounce timer on unmount
  useEffect(() => {
    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, []);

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

    if (isDirectPlayableAudioUrl(activeSong.customAudioUrl)) {
      engine.stop();
      const audio = new Audio(activeSong.customAudioUrl!.trim());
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
    void fetchBundledBackup().then((backup) => {
      if (backup) {
        void savePersistentWrappedData(backup);
        setData(backup);
        setCurrentSongIndex(0);
        setElapsedSec(0);
        pushToast('Respaldo restaurado', 'Volviste a cargar el respaldo de Jose y Jonatceli.', 'info');
        return;
      }
      const fresh = resetWrappedData();
      setData(fresh);
      setCurrentSongIndex(0);
      setElapsedSec(0);
      pushToast('Plantilla restaurada', 'Volviste a cargar los recuerdos de ejemplo.', 'info');
    });
  };

  const performCloudSync = useCallback(
    async (payload: WrappedData, user: User, showSuccessToast = false) => {
      setCloudSyncState('syncing');
      setCloudErrorMsg('');
      try {
        const result = await saveWrappedToCloud(payload, user, lastCloudHashesRef.current);
        lastCloudHashesRef.current = result.hashes;
        setCloudOwnerId(result.ownerId);
        setCloudSyncState('synced');
        if (result.skippedOversizedPhotos > 0 || result.skippedAudioCount > 0) {
          pushToast(
            'Sincronizado con avisos',
            'Algunas fotos muy grandes o audios MP3 incrustados quedaron solo en este navegador. Usa fotos más ligeras o enlaces https.',
            'warning',
          );
        } else if (showSuccessToast) {
          pushToast(
            'Guardado en la nube',
            'Tus recuerdos, fotos y canciones ya están seguros en Firestore.',
            'success',
          );
        }
      } catch (err) {
        setCloudSyncState('error');
        if (isQuotaExceededError(err)) {
          setCloudErrorMsg(
            `Se alcanzó el límite diario gratuito de Firestore. Se reinicia mañana. Detalles: ${getQuotaUpgradeUrl()}`,
          );
          pushToast(
            'Límite diario de Firestore',
            'El guardado gratuito se reinicia mañana (medianoche hora del Pacífico).',
            'warning',
          );
        } else {
          const msg = err instanceof Error ? err.message : 'No se pudo sincronizar con Firestore.';
          setCloudErrorMsg(msg);
          if (showSuccessToast) {
            pushToast('Error al subir a la nube', 'Revisa tu sesión de Google e intenta de nuevo.', 'warning');
          }
        }
      }
    },
    [pushToast],
  );

  const handleCloudSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      setAuthUser(user);
      setCloudErrorMsg('');
      pushToast('Sesión iniciada', `Conectado como ${user.email ?? 'tu cuenta Google'}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.';
      setCloudErrorMsg(msg);
      pushToast('No se pudo conectar', 'Acepta la ventana de Google para guardar en la nube.', 'warning');
    }
  };

  const handleCloudSignOut = async () => {
    await signOutGoogle();
    setAuthUser(null);
    pushToast('Sesión cerrada', 'Seguirá cargando la copia guardada en la nube.', 'info');
  };

  const handleManualCloudSync = async () => {
    if (!authUser) {
      pushToast('Conecta tu cuenta Google', 'Inicia sesión primero para guardar en la nube.', 'info');
      return;
    }
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    await performCloudSync(data, authUser, true);
  };

  const handleUpdateData = (next: WrappedData) => {
    setData(next);
    void savePersistentWrappedData(next).then((saved) => {
      if (!saved) {
        pushToast(
          'No se pudo guardar',
          'Revisa el espacio disponible del navegador o descarga una copia JSON.',
          'warning',
        );
      }
    });

    // Debounced automatic Firestore sync when signed in as the verified owner
    if (authUser && authUser.emailVerified && cloudOwnerId === authUser.uid) {
      setCloudSyncState('syncing');
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
      cloudSyncTimerRef.current = window.setTimeout(() => {
        cloudSyncTimerRef.current = null;
        void performCloudSync(next, authUser, false);
      }, 1500);
    }
  };

  if (isHydratingBackup) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0c0a0b] text-[#b9a9a4]">
        <p className="text-sm">Cargando recuerdos...</p>
      </div>
    );
  }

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
            cloudUserEmail={authUser?.email ?? null}
            cloudUserIsOwner={Boolean(authUser && (!cloudOwnerId || cloudOwnerId === authUser.uid))}
            cloudExists={Boolean(cloudOwnerId)}
            cloudSyncState={cloudSyncState}
            cloudErrorMsg={cloudErrorMsg}
            onCloudSignIn={() => void handleCloudSignIn()}
            onCloudSignOut={() => void handleCloudSignOut()}
            onCloudSyncNow={() => void handleManualCloudSync()}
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
