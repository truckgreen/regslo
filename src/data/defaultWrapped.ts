import type { WrappedData } from '../types/wrapped';
import { getUnlockDateIso } from '../utils/wrappedLogic';

export const IMAGE_HERO_COUPLE = '/src/assets/images/hero_wrapped_couple_1797785929553.jpg';
export const IMAGE_COFFEE_DATE = '/src/assets/images/moment_coffee_date_1797785929602.jpg';
export const IMAGE_SUNSET_BEACH = '/src/assets/images/moment_sunset_beach_1797785930736.jpg';
export const IMAGE_STARGAZING = '/src/assets/images/moment_stargazing_night_1797785931612.jpg';
export const IMAGE_WINTER_LIGHTS = '/src/assets/images/moment_winter_lights_1797785931450.jpg';

export function createDefaultWrapped(): WrappedData {
  return {
    version: 1,
    profile: {
      creatorName: 'Mateo',
      partnerName: 'Camila',
      year: 2026,
      headline: 'Todo lo que fuimos este 2026',
      subheadline:
        'Reuní nuestras fotos, canciones y esos instantes pequeños que convirtieron el año en mi lugar favorito. Solo se abrirá cuando llegue el 24 de diciembre.',
      coverImageUrl: IMAGE_HERO_COUPLE,
      unlockDateIso: getUnlockDateIso(2026),
      city: 'Madrid',
      anniversaryLabel: '18 de marzo',
      loveLetterTitle: 'Feliz 24 de diciembre, mi amor',
      loveLetterBody:
        'Si estás leyendo esto es porque por fin llegó la noche que tanto estuve esperando para entregarte este pequeño archivo de nosotros.\n\nGracias por las risas inesperadas en medio de un día cualquiera, por tomarme de la mano cuando hizo frío, por escuchar la misma canción diez veces seguidas en el coche y por hacer que los planes más simples se sintieran inolvidables.\n\nEste 2026 fue mi año favorito solo porque lo compartí contigo. Que el próximo nos encuentre con todavía más café lento, más atardeceres sin prisa y mil excusas nuevas para volver a elegirnos.',
      loveLetterSignoff: 'Con todo mi amor, hoy y siempre.',
      editorPin: '',
    },
    stats: {
      daysTogether: 365,
      datesCount: 48,
      hoursTalking: 612,
      tripsCount: 5,
      songsShared: 142,
      favoritePhrase: '¿Y si nos quedamos cinco minutos más?',
    },
    moments: [
      {
        id: 'moment-coffee',
        title: 'Nuestro café mientras llovía',
        dateLabel: '14 de febrero',
        location: 'El rincón de la ventana',
        chapter: 'Mañanas lentas',
        description:
          'Habíamos planeado caminar toda la tarde, pero la lluvia nos regaló la mejor excusa: dos cafés tibios, una rosa seca sobre la mesa y tres horas hablando de todo sin mirar el reloj.',
        imageUrl: IMAGE_COFFEE_DATE,
        songId: 'song-5',
      },
      {
        id: 'moment-beach',
        title: 'El atardecer rosa frente al mar',
        dateLabel: '19 de julio',
        location: 'Playa del Sur',
        chapter: 'Escapada de verano',
        description:
          'Caminamos descalzos cuando ya no quedaba nadie en la orilla. El cielo se tiñó de oro y rosa y recuerdo pensar que quería congelar ese segundo para poder volver a él siempre.',
        imageUrl: IMAGE_SUNSET_BEACH,
        songId: 'song-3',
      },
      {
        id: 'moment-stars',
        title: 'Noche de estrellas y manta de lana',
        dateLabel: '22 de octubre',
        location: 'Mirador del Valle',
        chapter: 'Noches tranquilas',
        description:
          'Subimos con una lámpara pequeña, chocolate caliente y una lista infinita de deseos. Entre risas y silencio, fue la noche en la que entendí que mi hogar eres tú.',
        imageUrl: IMAGE_STARGAZING,
        songId: 'song-1',
      },
      {
        id: 'moment-lights',
        title: 'Caminar bajo las luces de diciembre',
        dateLabel: '12 de diciembre',
        location: 'Callejón Viejo',
        chapter: 'Antesala del 24',
        description:
          'El suelo todavía brillaba después de la lluvia y las luces cálidas se reflejaban en todas partes. Nos abrazamos en la esquina y prometimos guardar esta foto para nuestro cierre de año.',
        imageUrl: IMAGE_WINTER_LIGHTS,
        songId: 'song-6',
      },
    ],
    songs: [
      {
        id: 'song-1',
        title: 'Piano de Medianoche',
        artist: 'Nuestra banda sonora',
        albumOrNote: 'La canción que sonó más veces juntos',
        lyricQuote: 'Y entre todas las luces del mundo, siempre te elegiría a ti.',
        durationSec: 194,
        presetId: 'piano-medianoche',
        accentColor: '#e14d6a',
      },
      {
        id: 'song-2',
        title: 'Lluvia de Invierno',
        artist: 'Acústico para dos',
        albumOrNote: 'Para las tardes de manta y ventana',
        lyricQuote: 'Afuera llueve despacio, pero aquí contigo todo está en calma.',
        durationSec: 212,
        presetId: 'lluvia-invierno',
        accentColor: '#dfb479',
      },
      {
        id: 'song-3',
        title: 'Vals de Octubre',
        artist: 'Atardeceres en la costa',
        albumOrNote: 'El viaje de verano en repetición',
        lyricQuote: 'Bailamos lento aunque no hubiera música cerca.',
        durationSec: 186,
        presetId: 'vals-octubre',
        accentColor: '#c96f82',
      },
      {
        id: 'song-4',
        title: 'Luz de Vela',
        artist: 'Cena sin prisa',
        albumOrNote: 'Nuestra playlist de domingo',
        lyricQuote: 'Me encanta la forma en que tu risa llena toda la habitación.',
        durationSec: 175,
        presetId: 'luz-vela',
        accentColor: '#d49a6a',
      },
      {
        id: 'song-5',
        title: 'Café Contigo',
        artist: 'Mañanas favoritas',
        albumOrNote: 'La que siempre ponemos al despertar',
        lyricQuote: 'Contigo hasta el lunes se siente como domingo.',
        durationSec: 164,
        presetId: 'cafe-contigo',
        accentColor: '#b97a8c',
      },
      {
        id: 'song-6',
        title: 'Brisa del 24',
        artist: 'Especial Nochebuena',
        albumOrNote: 'Guardada para la noche del desbloqueo',
        lyricQuote: 'Este regalo empieza cuando el reloj marca medianoche.',
        durationSec: 208,
        presetId: 'brisa-24',
        accentColor: '#e14d6a',
      },
    ],
    reasons: [
      {
        id: 'reason-1',
        title: 'La forma en que miras las cosas pequeñas',
        detail: 'Siempre encuentras belleza en una nube bonita, en una canción vieja o en un café recién hecho.',
      },
      {
        id: 'reason-2',
        title: 'Tu risa contagiosa',
        detail: 'No importa qué tan largo haya sido el día, basta escucharla para que todo se acomode.',
      },
      {
        id: 'reason-3',
        title: 'Cómo conviertes cualquier lugar en hogar',
        detail: 'Ya sea un viaje largo o el sofá de casa, contigo nunca quiero estar en otro sitio.',
      },
      {
        id: 'reason-4',
        title: 'Tu paciencia y ternura',
        detail: 'Gracias por escucharme de verdad y por cuidarme incluso en los días silenciosos.',
      },
    ],
    notifications: [
      {
        id: 'lock-1',
        kind: 'lock',
        title: 'Ey, no hagas trampa',
        message: 'Todavía no es 24 de diciembre. Guarda esa curiosidad bonita unos días más.',
        daysBeforeUnlock: 0,
      },
      {
        id: 'lock-2',
        kind: 'lock',
        title: 'Casi, pero todavía no',
        message: 'Tu sorpresa sigue envuelta con lacre. Prometo que la espera valdrá cada segundo.',
        daysBeforeUnlock: 0,
      },
      {
        id: 'lock-3',
        kind: 'lock',
        title: 'Un abrazo mientras esperas',
        message: 'Puedes escuchar nuestra playlist de fondo mientras llega la medianoche del 24.',
        daysBeforeUnlock: 0,
      },
      {
        id: 'teaser-4',
        kind: 'teaser',
        title: 'Pista 1 · Ya disponible',
        message: 'En este Wrapped hay una foto de nuestra tarde de lluvia y cafés tibios.',
        daysBeforeUnlock: 7,
      },
      {
        id: 'teaser-3',
        kind: 'teaser',
        title: 'Pista 2 · Faltan pocos días',
        message: 'Guardé una canción pensada solo para la noche en que abramos esto juntos.',
        daysBeforeUnlock: 4,
      },
      {
        id: 'teaser-2',
        kind: 'teaser',
        title: 'Pista 3 · Muy cerca',
        message: 'Prepara pañuelos (y tu manta favorita) para la última página del recorrido.',
        daysBeforeUnlock: 2,
      },
      {
        id: 'teaser-1',
        kind: 'teaser',
        title: 'Pista final · Nochebuena',
        message: 'Mañana a medianoche el candado se rompe y todo nuestro 2026 será tuyo.',
        daysBeforeUnlock: 1,
      },
    ],
    remindersEnabled: false,
  };
}
