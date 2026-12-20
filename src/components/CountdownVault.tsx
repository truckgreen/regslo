import { useState } from 'react';
import { Bell, Heart, Lock, LockOpen, Music2, Settings2 } from 'lucide-react';
import type { CountdownState, CustomNotification, WrappedData } from '../types/wrapped';
import { getTeaserBuckets, pad2 } from '../utils/wrappedLogic';
import { SmartImage } from './SmartImage';

interface CountdownVaultProps {
  data: WrappedData;
  countdown: CountdownState;
  isPlaying: boolean;
  onAttemptUnlock: () => void;
  onRevealTeaser: (teaser: CustomNotification) => void;
  onToggleReminders: () => void;
  onToggleMusic: () => void;
  onOpenStudio: () => void;
  lockShakeKey: number;
}

export function CountdownVault({
  data,
  countdown,
  isPlaying,
  onAttemptUnlock,
  onRevealTeaser,
  onToggleReminders,
  onToggleMusic,
  onOpenStudio,
  lockShakeKey,
}: CountdownVaultProps) {
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const { unlocked, locked } = getTeaserBuckets(
    data.notifications,
    countdown.days,
    countdown.isUnlocked,
  );

  const handleOpenTeaser = (item: CustomNotification) => {
    setRevealedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    onRevealTeaser(item);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 sm:pt-12 lg:px-8">
      {/* Split-Screen Editorial Hero */}
      <section className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="animate-soft-rise flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-sm text-[#dfb479]">
              <span>Para {data.profile.partnerName}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span>Edición {data.profile.year}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span>{data.profile.city}</span>
            </p>

            <h1 className="font-display mt-4 max-w-2xl text-balance text-4xl leading-[1.06] font-semibold tracking-tight text-[#f7f1eb] sm:text-5xl lg:text-6xl">
              {countdown.isUnlocked
                ? 'Por fin llegó nuestro 24 de diciembre'
                : data.profile.headline}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#b9a9a4] sm:text-lg">
              {countdown.isUnlocked
                ? `Todo lo que guardé durante el año ya está abierto para ti, ${data.profile.partnerName}. Sube el volumen y recórrelo sin prisa.`
                : data.profile.subheadline}
            </p>

            {/* Interactive Countdown Clock */}
            <div className="mt-8 border-y border-white/10 py-6">
              <div className="mb-4 flex items-center justify-between gap-4 text-xs text-[#b9a9a4]">
                <span>
                  {countdown.isUnlocked
                    ? 'Desbloqueado para siempre'
                    : `Se desbloquea el ${countdown.unlockLabel}`}
                </span>
                <span className="font-mono tabular-nums text-[#dfb479]">
                  {countdown.progressPercent}% del año
                </span>
              </div>

              <div
                className="grid grid-cols-4 gap-3 sm:gap-5"
                role="timer"
                aria-label="Cuenta regresiva hacia el 24 de diciembre"
                data-testid="countdown-timer"
              >
                {[
                  { label: 'Días', value: pad2(countdown.days) },
                  { label: 'Horas', value: pad2(countdown.hours) },
                  { label: 'Minutos', value: pad2(countdown.minutes) },
                  { label: 'Segundos', value: pad2(countdown.seconds) },
                ].map((unit) => (
                  <div key={unit.label} className="rounded-xl bg-[#151113] p-3 text-center sm:p-4">
                    <span className="font-mono block text-3xl font-semibold tracking-tight tabular-nums text-[#f7f1eb] sm:text-4xl lg:text-5xl">
                      {unit.value}
                    </span>
                    <span className="mt-1.5 block text-xs text-[#b9a9a4]">{unit.label}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e14d6a] to-[#dfb479] transition-[width] duration-700"
                  style={{ width: `${countdown.progressPercent}%` }}
                />
              </div>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                key={lockShakeKey}
                type="button"
                onClick={onAttemptUnlock}
                data-testid="unlock-cta"
                className={`inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-full px-6 py-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0a0b] ${
                  countdown.isUnlocked
                    ? 'bg-[#e14d6a] text-[#f7f1eb] hover:bg-[#eb5d78] active:scale-[0.98]'
                    : 'border border-[#e14d6a]/60 bg-[#201317] text-[#f7f1eb] hover:bg-[#2a181e]'
                } ${!countdown.isUnlocked && lockShakeKey > 0 ? 'animate-lock-shake' : ''}`}
              >
                {countdown.isUnlocked ? (
                  <>
                    <LockOpen className="h-4 w-4" />
                    Abrir Nuestro Wrapped
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-[#e14d6a]" />
                    Abrir Nuestro Wrapped
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleMusic}
                className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-transparent px-5 py-3 text-sm font-medium text-[#f7f1eb] transition-colors hover:bg-white/[0.06]"
              >
                <Music2 className="h-4 w-4 text-[#dfb479]" />
                {isPlaying ? 'Pausar música' : 'Escuchar playlist'}
              </button>

              <button
                type="button"
                onClick={onToggleReminders}
                className={`inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-full px-4 py-3 text-sm transition-colors ${
                  data.remindersEnabled
                    ? 'bg-white/10 text-[#dfb479]'
                    : 'text-[#b9a9a4] hover:bg-white/[0.05] hover:text-[#f7f1eb]'
                }`}
              >
                <Bell className="h-4 w-4" />
                {data.remindersEnabled ? 'Avisos activos' : 'Activar avisos'}
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-[#b9a9a4]">
            <span>
              {data.moments.length} recuerdos guardados
              <span aria-hidden="true" className="mx-2 text-white/25">
                ·
              </span>
              {data.songs.length} canciones en la playlist
              <span aria-hidden="true" className="mx-2 text-white/25">
                ·
              </span>
              {unlocked.length} {unlocked.length === 1 ? 'pista abierta' : 'pistas abiertas'}
            </span>
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1.5 font-medium text-[#f7f1eb] underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-[#e14d6a]"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Editar recuerdos y mensajes
            </button>
          </div>
        </div>

        {/* Right Hero Frame: Locked Polaroid/Editorial Portrait */}
        <div className="relative lg:col-span-5">
          <div className="relative h-full min-h-[380px] overflow-hidden rounded-3xl border border-white/10 bg-[#151113] shadow-2xl sm:min-h-[460px] lg:min-h-full">
            <SmartImage
              src={data.profile.coverImageUrl}
              alt={`Portada de Nuestro Wrapped ${data.profile.year} para ${data.profile.partnerName}`}
              className="h-full w-full"
              imgClassName={`h-full w-full object-cover transition-all duration-700 ${
                countdown.isUnlocked ? 'scale-100 blur-0 brightness-95' : 'scale-105 blur-[2px] brightness-75'
              }`}
              fallbackLabel={`${data.profile.partnerName} & ${data.profile.creatorName}`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c0a0b]/90 via-[#0c0a0b]/25 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
              <div className="flex items-center gap-2 text-xs text-[#dfb479]">
                {countdown.isUnlocked ? (
                  <Heart className="h-3.5 w-3.5 fill-[#e14d6a] text-[#e14d6a]" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                <span>
                  {countdown.isUnlocked
                    ? 'Listo para revivir juntos'
                    : 'Sellado hasta el 24 de diciembre'}
                </span>
              </div>
              <p className="font-display mt-2 text-2xl font-semibold text-[#f7f1eb]">
                {data.profile.partnerName} &amp; {data.profile.creatorName}
              </p>
              <p className="mt-1 text-sm text-[#f7f1eb]/75">
                {data.profile.anniversaryLabel
                  ? `Desde el ${data.profile.anniversaryLabel} · ${data.stats.daysTogether} días compartidos`
                  : `${data.stats.daysTogether} días compartidos`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Teaser Summary Row (Full Width below split) */}
      <section className="mt-14 border-t border-white/10 pt-10" aria-labelledby="teasers-heading">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs text-[#dfb479]">Notificaciones personalizadas</p>
            <h2
              id="teasers-heading"
              className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#f7f1eb] sm:text-3xl"
            >
              Pistas de camino al 24
            </h2>
          </div>
          <p className="text-sm text-[#b9a9a4]">
            Toca cada pista disponible para abrir el mensaje del día.
          </p>
        </div>

        {unlocked.length === 0 && locked.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-[#151113] p-6 text-sm text-[#b9a9a4]">
            Todavía no hay pistas configuradas. Puedes agregar notificaciones personalizadas en
            Personalizar.
          </div>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...unlocked, ...locked].map((item) => {
              const isOpen = countdown.isUnlocked || countdown.days <= item.daysBeforeUnlock;
              const isRevealed = revealedIds.includes(item.id) || countdown.isUnlocked;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenTeaser(item)}
                  className={`flex min-h-[152px] flex-col justify-between rounded-2xl border p-5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfb479] ${
                    isOpen
                      ? isRevealed
                        ? 'border-[#e14d6a]/40 bg-[#1a1216]'
                        : 'border-white/15 bg-[#151113] hover:border-[#dfb479]/60 hover:bg-[#1c1619]'
                      : 'border-white/5 bg-[#110e10] opacity-75 hover:opacity-95'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-xs">
                    <span className={isOpen ? 'text-[#dfb479]' : 'text-[#b9a9a4]'}>
                      {item.daysBeforeUnlock === 0
                        ? 'Noche del 24'
                        : item.daysBeforeUnlock === 1
                          ? 'Falta 1 día'
                          : `Faltan ${item.daysBeforeUnlock} días`}
                    </span>
                    {isOpen ? (
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isRevealed ? 'fill-[#e14d6a] text-[#e14d6a]' : 'text-[#dfb479]'
                        }`}
                      />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#b9a9a4]" />
                    )}
                  </div>

                  <div className="mt-4">
                    <h3 className="font-display text-lg font-medium leading-snug text-[#f7f1eb]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#b9a9a4]">
                      {isOpen
                        ? isRevealed
                          ? item.message
                          : 'Toca para descubrir este mensaje.'
                        : 'Se abrirá automáticamente cuando estemos más cerca del 24.'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Subtle promise strip */}
      <section className="mt-14 grid gap-6 border-t border-white/10 pt-10 sm:grid-cols-3">
        <div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#f7f1eb]">
            {data.stats.datesCount}
          </p>
          <p className="mt-1 text-sm text-[#b9a9a4]">Citas y planes guardados en el archivo</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#f7f1eb]">
            {data.stats.hoursTalking} h
          </p>
          <p className="mt-1 text-sm text-[#b9a9a4]">Hablando sin notar cómo pasa la noche</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#f7f1eb]">
            {data.stats.songsShared}
          </p>
          <p className="mt-1 text-sm text-[#b9a9a4]">Canciones que nos mandamos este año</p>
        </div>
      </section>
    </main>
  );
}
