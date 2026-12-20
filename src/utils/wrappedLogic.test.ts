import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWrappedSlides,
  formatDuration,
  getCountdownState,
  getLockMessage,
  getTeaserBuckets,
  getUnlockDateIso,
  isDirectPlayableAudioUrl,
  isLegacyDemoData,
  parseLocalDateMs,
  reorderItems,
  safeParseBackup,
  validateMomentInput,
  validateNotificationInput,
  validateSongInput,
} from './wrappedLogic';
import type { WrappedData } from '../types/wrapped';

const sampleData: WrappedData = {
  version: 1,
  profile: {
    creatorName: 'Diego',
    partnerName: 'Valeria',
    year: 2026,
    headline: 'Nuestro 2026',
    subheadline: 'Un año contigo',
    coverImageUrl: '/cover.jpg',
    unlockDateIso: getUnlockDateIso(2026),
    city: 'Ciudad de México',
    anniversaryLabel: '14 de febrero',
    loveLetterTitle: 'Feliz 24',
    loveLetterBody: 'Gracias por cada abrazo.',
    loveLetterSignoff: 'Con amor, Diego',
    editorPin: '',
  },
  stats: {
    daysTogether: 365,
    datesCount: 42,
    hoursTalking: 640,
    tripsCount: 4,
    songsShared: 128,
    favoritePhrase: 'Un café más',
  },
  moments: [
    {
      id: 'm1',
      title: 'Café bajo la lluvia',
      dateLabel: 'Marzo 2026',
      location: 'Roma Norte',
      chapter: 'Inicio',
      description: 'Nos quedamos dos horas mirando llover.',
      imageUrl: '/m1.jpg',
    },
  ],
  songs: [
    {
      id: 's1',
      title: 'Piano de Medianoche',
      artist: 'Para Valeria',
      albumOrNote: 'Nuestra favorita',
      lyricQuote: 'Cada acorde me recuerda a ti',
      durationSec: 185,
      presetId: 'piano-medianoche',
      accentColor: '#e14d6a',
    },
  ],
  reasons: [{ id: 'r1', title: 'Tu risa', detail: 'Ilumina cualquier día.' }],
  notifications: [
    { id: 'n1', kind: 'lock', title: 'Paciencia', message: 'Aún faltan días', daysBeforeUnlock: 0 },
    { id: 'n2', kind: 'teaser', title: 'Pista 1', message: 'Un café especial', daysBeforeUnlock: 4 },
    { id: 'n3', kind: 'teaser', title: 'Pista final', message: 'Ya casi es 24', daysBeforeUnlock: 1 },
  ],
  remindersEnabled: false,
};

test('countdown stays locked before Dec 24 and computes exact remaining time', () => {
  const now = new Date(2026, 11, 20, 12, 30, 0, 0).getTime();
  const state = getCountdownState(now, '2026-12-24T00:00:00');
  assert.equal(state.isUnlocked, false);
  assert.equal(state.days, 3);
  assert.equal(state.hours, 11);
  assert.equal(state.minutes, 30);
  assert.equal(state.seconds, 0);
  assert.equal(state.unlockLabel, '24 de diciembre de 2026');
});

test('countdown unlocks cleanly at Dec 24 00:00:00 and stays unlocked after', () => {
  const exact = parseLocalDateMs('2026-12-24T00:00:00');
  assert.equal(getCountdownState(exact, '2026-12-24T00:00:00').isUnlocked, true);
  const later = new Date(2026, 11, 25, 18, 0, 0, 0).getTime();
  const state = getCountdownState(later, '2026-12-24T00:00:00');
  assert.equal(state.isUnlocked, true);
  assert.equal(state.totalMsRemaining, 0);
  assert.equal(state.progressPercent, 100);
});

test('lock messages cycle custom messages and fall back gracefully', () => {
  assert.equal(getLockMessage(sampleData.notifications, 0).title, 'Paciencia');
  assert.equal(getLockMessage([], 2, '24 de diciembre de 2026').title, 'Aún no es el momento');
});

test('teaser buckets unlock based on days remaining', () => {
  const before = getTeaserBuckets(sampleData.notifications, 3, false);
  assert.equal(before.unlocked.length, 1);
  assert.equal(before.unlocked[0].id, 'n2');
  assert.equal(before.locked.length, 1);
  assert.equal(before.locked[0].id, 'n3');

  const unlocked = getTeaserBuckets(sampleData.notifications, 0, true);
  assert.equal(unlocked.unlocked.length, 2);
  assert.equal(unlocked.locked.length, 0);
});

test('form validators reject missing or invalid fields', () => {
  assert.equal(validateMomentInput({ title: '', dateLabel: 'Mayo', description: 'Un día bonito' }).valid, false);
  assert.equal(validateMomentInput({ title: 'Cena', dateLabel: 'Mayo', description: 'ok' }).valid, false);
  assert.equal(validateMomentInput({ title: 'Cena', dateLabel: 'Mayo', description: 'Fue mágica de principio a fin.' }).valid, true);

  assert.equal(validateSongInput({ title: 'Canción', artist: 'Artista', durationSec: 5 }).valid, false);
  assert.equal(
    validateSongInput({
      title: 'Canción',
      artist: 'Artista',
      durationSec: 120,
      customAudioUrl: 'ftp://invalid.com/a.mp3',
    }).valid,
    false,
  );
  assert.equal(validateSongInput({ title: 'Canción', artist: 'Artista', durationSec: 120 }).valid, true);

  assert.equal(
    validateNotificationInput({ title: 'Hola', message: 'Te quiero', kind: 'teaser', daysBeforeUnlock: -2 }).valid,
    false,
  );
  assert.equal(
    validateNotificationInput({ title: 'Hola', message: 'Te quiero', kind: 'teaser', daysBeforeUnlock: 2 }).valid,
    true,
  );
});

test('buildWrappedSlides constructs ordered interactive chapters', () => {
  const slides = buildWrappedSlides(sampleData);
  assert.deepEqual(
    slides.map((s) => s.kind),
    ['cover', 'stats', 'top-song', 'moment', 'reasons', 'playlist', 'teasers', 'letter'],
  );
});

test('reorderItems moves elements immutably and formatDuration formats mm:ss', () => {
  const list = ['a', 'b', 'c'];
  assert.deepEqual(reorderItems(list, 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(list, ['a', 'b', 'c']);
  assert.equal(formatDuration(185), '3:05');
});

test('safeParseBackup validates valid JSON backups and rejects malformed input', () => {
  const padded = {
    ...sampleData,
    profile: { ...sampleData.profile, partnerName: 'Valeria ', city: 'CDMX ' },
  };
  const good = safeParseBackup(JSON.stringify(padded));
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.data.profile.partnerName, 'Valeria');
    assert.equal(good.data.profile.city, 'CDMX');
  }
  assert.equal(safeParseBackup('not-json').ok, false);
  assert.equal(safeParseBackup('{"hello":"world"}').ok, false);
});

test('isDirectPlayableAudioUrl rejects streaming web pages like Spotify and allows direct audio', () => {
  assert.equal(isDirectPlayableAudioUrl(''), false);
  assert.equal(isDirectPlayableAudioUrl(undefined), false);
  assert.equal(isDirectPlayableAudioUrl('https://open.spotify.com/intl-es/track/abc123'), false);
  assert.equal(isDirectPlayableAudioUrl('https://www.youtube.com/watch?v=xyz'), false);
  assert.equal(isDirectPlayableAudioUrl('https://cdn.example.com/song.mp3'), true);
  assert.equal(isDirectPlayableAudioUrl('data:audio/mpeg;base64,AAAA'), true);
});

test('formatUnlockLabel includes time when unlock is not at midnight and detects legacy demo data', () => {
  const evening = new Date(2026, 11, 20, 12, 0, 0, 0).getTime();
  const state = getCountdownState(evening, '2026-12-24T21:00:00');
  assert.equal(state.unlockLabel, '24 de diciembre de 2026 · 21:00');

  assert.equal(isLegacyDemoData(sampleData), false);
  assert.equal(
    isLegacyDemoData({
      ...sampleData,
      profile: { ...sampleData.profile, creatorName: 'Mateo', partnerName: 'Camila' },
      moments: [{ ...sampleData.moments[0], id: 'moment-coffee' }],
    }),
    true,
  );
});
