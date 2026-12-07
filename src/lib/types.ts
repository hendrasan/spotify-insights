export interface RawStreamEvent {
  epoch: number;
  ms: number;
  track: string;
  artist: string;
  album: string;
  trackKey: string;
  shuffle: boolean;
  skipped: boolean | null;
  reasonStart: string;
  reasonEnd: string;
  platform: string;
  sourceFile: string;
}

export interface DatedStreamEvent extends RawStreamEvent {
  y: number;
  m: number; // 0..11
  day: number;
  dow: number; // 0..6 (Sun..Sat)
  hour: number;
  min: number;
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  label: string;
}

export type SpotifyFileKind = 'audio' | 'video' | 'other_json';

export interface ParsedFileSummary {
  id: string;
  name: string;
  sizeBytes: number;
  kind: SpotifyFileKind;
  yearLabel: string | null;
  partIndex: number | null;
  totalRows: number;
  validMusicRows: number;
  nonMusicRows: number;
  firstDate: string | null;
  lastDate: string | null;
  included: boolean;
}

export interface SplitFileHint {
  id: string;
  year: string;
  message: string;
}

export type TimezoneOption = 'local' | '7' | '8' | '9' | '0' | '-5' | '-8' | '1';
export type PlaybackMode = 'all' | 'shuffle' | 'sequential';
export type MetricMode = 'time' | 'plays';
export type HabitTab = 'streaks' | 'staples' | 'binges' | 'flash' | 'gotos' | 'comebacks';
export type LeaderboardTab = 'tracks' | 'artists' | 'albums';
export type LeaderboardSort = 'metric' | 'ms' | 'plays' | 'name';

export interface FilterState {
  year: string; // 'all' | '2021' | ...
  tz: TimezoneOption;
  skipSec: number;
  mode: PlaybackMode;
  metric: MetricMode;
}

export interface TrackStat {
  trackKey: string;
  track: string;
  artist: string;
  album: string;
  ms: number;
  plays: number;
  done: number;
  monthCounts: Map<string, number>;
  dates: string[];
}

export interface ArtistStat {
  artist: string;
  ms: number;
  plays: number;
  tracks: Map<string, number>;
  monthMs: Map<string, number>;
  monthPlays: Map<string, number>;
}

export interface AlbumStat {
  albumKey: string;
  album: string;
  artist: string;
  ms: number;
  plays: number;
  tracks: Set<string>;
}

export interface DayStat {
  ms: number;
  plays: number;
}

export interface MonthStat {
  monthKey: string;
  y: number;
  m: number;
  ms: number;
  plays: number;
  artists: Map<string, number>;
  tracks: Map<string, number>;
  newPlays: number;
  retPlays: number;
}

export interface SessionInfo {
  startEvent: DatedStreamEvent;
  endEvent: DatedStreamEvent;
  ms: number;
  plays: number;
  artists: Map<string, number>;
  topArtist: string;
}

export interface TodBucket {
  name: string;
  sub: string;
  ms: number;
  plays: number;
  artists: Map<string, number>;
  tracks: Map<string, number>;
}

export interface WeekSplitBucket {
  ms: number;
  plays: number;
  artists: Map<string, number>;
  tracks: Map<string, number>;
  days: Set<string>;
}

export interface TrackStreakItem {
  track: string;
  artist: string;
  streak: number;
  start: string;
  end: string;
  plays: number;
}

export interface ArtistStreakItem {
  artist: string;
  streak: number;
  start: string;
  end: string;
}

export interface StapleItem {
  track: string;
  artist: string;
  monthsCount: number;
  monthMap: Map<number, number>;
  plays: number;
  ms: number;
}

export interface BingeItem {
  track: string;
  artist: string;
  dateKey: string;
  plays: number;
  ms: number;
}

export interface FlashObsessionItem {
  track: string;
  artist: string;
  peakMonth: string;
  peakPlays: number;
  totalPlays: number;
  share: number;
}

export interface CountItem {
  track: string;
  artist: string;
  count: number;
}

export interface ComebackItem {
  track: string;
  artist: string;
  gap: number;
  fromD: string;
  toD: string;
  plays: number;
}

export interface OneHitItem {
  artist: string;
  hitTrack: string;
  share: number;
  plays: number;
}

export interface DeepCutItem {
  artist: string;
  uniqueTracks: number;
  plays: number;
  ms: number;
}

export interface AlbumSessionItem {
  album: string;
  artist: string;
  dateKey: string;
  uniqueTracks: number;
  plays: number;
  ms: number;
}

export interface PairingItem {
  aTrack: string;
  aArtist: string;
  bTrack: string;
  bArtist: string;
  count: number;
}

export interface YearSummary {
  year: string;
  plays: number;
  ms: number;
}

export interface ComputedAnalytics {
  totalMs: number;
  totalPlays: number;
  completedPlays: number;
  shufflePlays: number;
  excludedSkips: number;
  uniqueTracks: number;
  uniqueArtists: number;
  activeDays: number;
  firstEvent: DatedStreamEvent;
  lastEvent: DatedStreamEvent;
  marathon: SessionInfo | null;
  daysMap: Map<string, DayStat>;
  sortedDays: string[];
  maxActiveStreak: number;
  maxQuietStreak: number;
  months: MonthStat[];
  rhythm: DayStat[][]; // [7][24]
  todBuckets: TodBucket[];
  wkSplit: {
    weekday: WeekSplitBucket;
    weekend: WeekSplitBucket;
  };
  tracksMap: Map<string, TrackStat>;
  artistsMap: Map<string, ArtistStat>;
  albumsMap: Map<string, AlbumStat>;
  oneHitWonders: OneHitItem[];
  deepCuts: DeepCutItem[];
  albumSessions: AlbumSessionItem[];
  trackStreaks: TrackStreakItem[];
  topArtistStreak: ArtistStreakItem | null;
  staples: StapleItem[];
  binges: BingeItem[];
  flashObsessions: FlashObsessionItem[];
  goTos: CountItem[];
  instantReplays: CountItem[];
  comebacks: ComebackItem[];
  openers: CountItem[];
  closers: CountItem[];
  neverSkipped: TrackStat[];
  pairings: PairingItem[];
  peakHour: number;
}
