export type AudioPresetId =
  | 'piano-medianoche'
  | 'lluvia-invierno'
  | 'vals-octubre'
  | 'luz-vela'
  | 'cafe-contigo'
  | 'brisa-24';

export type AppView = 'vault' | 'story' | 'album' | 'studio';

export type StudioTab = 'pareja' | 'momentos' | 'playlist' | 'notificaciones' | 'respaldo';

export interface CoupleProfile {
  creatorName: string;
  partnerName: string;
  year: number;
  headline: string;
  subheadline: string;
  coverImageUrl: string;
  /** Local ISO date string in format YYYY-MM-DDTHH:mm:ss */
  unlockDateIso: string;
  city: string;
  anniversaryLabel: string;
  loveLetterTitle: string;
  loveLetterBody: string;
  loveLetterSignoff: string;
  editorPin: string;
}

export interface YearStats {
  daysTogether: number;
  datesCount: number;
  hoursTalking: number;
  tripsCount: number;
  songsShared: number;
  favoritePhrase: string;
}

export interface MomentItem {
  id: string;
  title: string;
  dateLabel: string;
  location: string;
  chapter: string;
  description: string;
  imageUrl: string;
  songId?: string;
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  albumOrNote: string;
  lyricQuote: string;
  durationSec: number;
  presetId: AudioPresetId;
  customAudioUrl?: string;
  spotifyUrl?: string;
  accentColor: string;
}

export interface LoveReason {
  id: string;
  title: string;
  detail: string;
}

export interface CustomNotification {
  id: string;
  kind: 'lock' | 'teaser';
  title: string;
  message: string;
  /** For teaser kind: unlocks when daysRemaining <= daysBeforeUnlock */
  daysBeforeUnlock: number;
  read?: boolean;
}

export interface WrappedData {
  version: number;
  profile: CoupleProfile;
  stats: YearStats;
  moments: MomentItem[];
  songs: SongItem[];
  reasons: LoveReason[];
  notifications: CustomNotification[];
  remindersEnabled: boolean;
}

export interface CountdownState {
  isUnlocked: boolean;
  totalMsRemaining: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  progressPercent: number;
  unlockLabel: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  tone: 'romantic' | 'info' | 'success' | 'warning';
}

export type StorySlide =
  | { id: string; kind: 'cover'; kicker: string; title: string; subtitle: string; imageUrl: string }
  | { id: string; kind: 'stats'; kicker: string; title: string; stats: YearStats }
  | { id: string; kind: 'top-song'; kicker: string; title: string; song: SongItem }
  | { id: string; kind: 'moment'; kicker: string; moment: MomentItem; index: number; total: number }
  | { id: string; kind: 'reasons'; kicker: string; title: string; reasons: LoveReason[] }
  | { id: string; kind: 'playlist'; kicker: string; title: string; songs: SongItem[] }
  | { id: string; kind: 'teasers'; kicker: string; title: string; teasers: CustomNotification[] }
  | {
      id: string;
      kind: 'letter';
      kicker: string;
      title: string;
      body: string;
      signoff: string;
      partnerName: string;
      creatorName: string;
      year: number;
    };
