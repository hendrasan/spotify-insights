import { MONTH_NAMES } from './format';
import type {
  AlbumSessionItem,
  AlbumStat,
  ArtistStat,
  ArtistStreakItem,
  BingeItem,
  ComebackItem,
  ComputedAnalytics,
  CountItem,
  DatedStreamEvent,
  DayStat,
  DeepCutItem,
  FilterState,
  FlashObsessionItem,
  MonthStat,
  OneHitItem,
  PairingItem,
  RawStreamEvent,
  SessionInfo,
  StapleItem,
  TimezoneOption,
  TodBucket,
  TrackStat,
  TrackStreakItem,
  YearSummary,
} from './types';

export function getDateParts(epochMs: number, tz: TimezoneOption) {
  if (tz === 'local') {
    const d = new Date(epochMs);
    const y = d.getFullYear();
    const m = d.getMonth();
    const day = d.getDate();
    const hour = d.getHours();
    const min = d.getMinutes();
    return {
      y,
      m,
      day,
      dow: d.getDay(),
      hour,
      min,
      dateKey: `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      monthKey: `${y}-${String(m + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[m]} ${day}, ${y} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    };
  }

  const offsetMs = Number(tz) * 3600000;
  const d = new Date(epochMs + offsetMs);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const hour = d.getUTCHours();
  const min = d.getUTCMinutes();
  return {
    y,
    m,
    day,
    dow: d.getUTCDay(),
    hour,
    min,
    dateKey: `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    monthKey: `${y}-${String(m + 1).padStart(2, '0')}`,
    label: `${MONTH_NAMES[m]} ${day}, ${y} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
  };
}

export function daysBetween(dateKeyA: string, dateKeyB: string): number {
  const a = Date.parse(`${dateKeyA}T00:00:00Z`);
  const b = Date.parse(`${dateKeyB}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

export function mergeAndDedupeEvents(
  existing: RawStreamEvent[],
  incoming: RawStreamEvent[],
): { events: RawStreamEvent[]; duplicatesRemoved: number } {
  const combined = [...existing, ...incoming];
  combined.sort((a, b) => a.epoch - b.epoch);
  const deduped: RawStreamEvent[] = [];
  let duplicatesRemoved = 0;

  for (let i = 0; i < combined.length; i++) {
    const cur = combined[i];
    const prev = deduped[deduped.length - 1];
    if (prev && prev.epoch === cur.epoch && prev.trackKey === cur.trackKey && prev.ms === cur.ms) {
      duplicatesRemoved++;
      continue;
    }
    deduped.push(cur);
  }

  return { events: deduped, duplicatesRemoved };
}

export function extractAvailableYears(
  rawEvents: RawStreamEvent[],
  tz: TimezoneOption,
  skipSec: number,
): YearSummary[] {
  const minMs = skipSec * 1000;
  const map = new Map<string, { plays: number; ms: number }>();

  for (let i = 0; i < rawEvents.length; i++) {
    const ev = rawEvents[i];
    if (ev.ms < minMs) continue;
    const year = String(getDateParts(ev.epoch, tz).y);
    const cur = map.get(year);
    if (cur) {
      cur.plays += 1;
      cur.ms += ev.ms;
    } else {
      map.set(year, { plays: 1, ms: ev.ms });
    }
  }

  return Array.from(map.entries())
    .map(([year, stats]) => ({ year, plays: stats.plays, ms: stats.ms }))
    .sort((a, b) => b.year.localeCompare(a.year));
}

export function computeAnalytics(
  rawEvents: RawStreamEvent[],
  filters: FilterState,
): ComputedAnalytics | null {
  const minMs = filters.skipSec * 1000;
  let excludedSkips = 0;
  const events: DatedStreamEvent[] = [];

  for (let i = 0; i < rawEvents.length; i++) {
    const ev = rawEvents[i];
    const dp = getDateParts(ev.epoch, filters.tz);
    if (filters.year !== 'all' && String(dp.y) !== filters.year) continue;
    if (ev.ms < minMs) {
      excludedSkips++;
      continue;
    }
    if (filters.mode === 'shuffle' && !ev.shuffle) continue;
    if (filters.mode === 'sequential' && ev.shuffle) continue;
    events.push({ ...ev, ...dp });
  }

  if (events.length === 0) return null;

  let totalMs = 0;
  let completedPlays = 0;
  let shufflePlays = 0;
  const totalPlays = events.length;

  const tracksMap = new Map<string, TrackStat>();
  const artistsMap = new Map<string, ArtistStat>();
  const albumsMap = new Map<string, AlbumStat>();
  const daysMap = new Map<string, DayStat>();
  const monthsMap = new Map<string, MonthStat>();
  const rhythm: DayStat[][] = Array.from({ length: 7 }, () =>
    Array.from({ length: 24 }, () => ({ ms: 0, plays: 0 })),
  );

  const todBuckets: TodBucket[] = [
    { name: 'Morning', sub: '05:00 – 10:59', ms: 0, plays: 0, artists: new Map(), tracks: new Map() },
    { name: 'Afternoon', sub: '11:00 – 16:59', ms: 0, plays: 0, artists: new Map(), tracks: new Map() },
    { name: 'Evening', sub: '17:00 – 21:59', ms: 0, plays: 0, artists: new Map(), tracks: new Map() },
    { name: 'Late Night', sub: '22:00 – 04:59', ms: 0, plays: 0, artists: new Map(), tracks: new Map() },
  ];

  const wkSplit = {
    weekday: { ms: 0, plays: 0, artists: new Map<string, number>(), tracks: new Map<string, number>(), days: new Set<string>() },
    weekend: { ms: 0, plays: 0, artists: new Map<string, number>(), tracks: new Map<string, number>(), days: new Set<string>() },
  };

  const seenTracksGlobal = new Set<string>();
  const trackDaysMap = new Map<string, Set<string>>();
  const artistDaysMap = new Map<string, Set<string>>();
  const trackMonthsMap = new Map<string, Map<number, number>>();
  const trackDayCount = new Map<string, BingeItem>();
  const goToMap = new Map<string, CountItem>();
  const instantReplayMap = new Map<string, CountItem>();
  const pairingsMap = new Map<string, PairingItem>();

  const SESSION_GAP = 30 * 60000;
  const sessions: SessionInfo[] = [];
  let curSession: SessionInfo | null = null;

  interface AlbumRun {
    album: string;
    artist: string;
    dateKey: string;
    tracks: Set<string>;
    plays: number;
    ms: number;
  }

  const albumSessions: AlbumSessionItem[] = [];
  let curAlbRun: AlbumRun | null = null;

  const flushAlbRun = () => {
    if (curAlbRun && curAlbRun.tracks.size >= 5) {
      albumSessions.push({
        album: curAlbRun.album,
        artist: curAlbRun.artist,
        dateKey: curAlbRun.dateKey,
        uniqueTracks: curAlbRun.tracks.size,
        plays: curAlbRun.plays,
        ms: curAlbRun.ms,
      });
    }
    curAlbRun = null;
  };

  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    const prev = i > 0 ? events[i - 1] : null;
    totalMs += e.ms;
    if (e.reasonEnd === 'trackdone') completedPlays++;
    if (e.shuffle) shufflePlays++;

    const mVal = filters.metric === 'time' ? e.ms : 1;

    // Track aggregate
    let tObj = tracksMap.get(e.trackKey);
    if (!tObj) {
      tObj = {
        trackKey: e.trackKey,
        track: e.track,
        artist: e.artist,
        album: e.album,
        ms: 0,
        plays: 0,
        done: 0,
        monthCounts: new Map(),
        dates: [],
      };
      tracksMap.set(e.trackKey, tObj);
    }
    tObj.ms += e.ms;
    tObj.plays += 1;
    if (e.reasonEnd === 'trackdone') tObj.done += 1;
    tObj.monthCounts.set(e.monthKey, (tObj.monthCounts.get(e.monthKey) ?? 0) + 1);
    tObj.dates.push(e.dateKey);

    // Artist aggregate
    let aObj = artistsMap.get(e.artist);
    if (!aObj) {
      aObj = {
        artist: e.artist,
        ms: 0,
        plays: 0,
        tracks: new Map(),
        monthMs: new Map(),
        monthPlays: new Map(),
      };
      artistsMap.set(e.artist, aObj);
    }
    aObj.ms += e.ms;
    aObj.plays += 1;
    aObj.tracks.set(e.trackKey, (aObj.tracks.get(e.trackKey) ?? 0) + 1);
    aObj.monthMs.set(e.monthKey, (aObj.monthMs.get(e.monthKey) ?? 0) + e.ms);
    aObj.monthPlays.set(e.monthKey, (aObj.monthPlays.get(e.monthKey) ?? 0) + 1);

    // Album aggregate
    const albKey = `${e.album}|||${e.artist}`;
    let alObj = albumsMap.get(albKey);
    if (!alObj) {
      alObj = { albumKey: albKey, album: e.album, artist: e.artist, ms: 0, plays: 0, tracks: new Set() };
      albumsMap.set(albKey, alObj);
    }
    alObj.ms += e.ms;
    alObj.plays += 1;
    alObj.tracks.add(e.trackKey);

    // Day aggregate
    let dObj = daysMap.get(e.dateKey);
    if (!dObj) {
      dObj = { ms: 0, plays: 0 };
      daysMap.set(e.dateKey, dObj);
    }
    dObj.ms += e.ms;
    dObj.plays += 1;

    // Month aggregate
    let mObj = monthsMap.get(e.monthKey);
    if (!mObj) {
      mObj = {
        monthKey: e.monthKey,
        y: e.y,
        m: e.m,
        ms: 0,
        plays: 0,
        artists: new Map(),
        tracks: new Map(),
        newPlays: 0,
        retPlays: 0,
      };
      monthsMap.set(e.monthKey, mObj);
    }
    mObj.ms += e.ms;
    mObj.plays += 1;
    mObj.artists.set(e.artist, (mObj.artists.get(e.artist) ?? 0) + mVal);
    mObj.tracks.set(e.trackKey, (mObj.tracks.get(e.trackKey) ?? 0) + mVal);
    if (!seenTracksGlobal.has(e.trackKey)) {
      seenTracksGlobal.add(e.trackKey);
      mObj.newPlays += 1;
    } else {
      mObj.retPlays += 1;
    }

    // Rhythm & Time of Day
    rhythm[e.dow][e.hour].ms += e.ms;
    rhythm[e.dow][e.hour].plays += 1;

    const todIdx =
      e.hour >= 5 && e.hour < 11 ? 0 : e.hour >= 11 && e.hour < 17 ? 1 : e.hour >= 17 && e.hour < 22 ? 2 : 3;
    const tb = todBuckets[todIdx];
    tb.ms += e.ms;
    tb.plays += 1;
    tb.artists.set(e.artist, (tb.artists.get(e.artist) ?? 0) + mVal);
    tb.tracks.set(e.trackKey, (tb.tracks.get(e.trackKey) ?? 0) + mVal);

    // Weekday vs Weekend
    const wk = e.dow === 0 || e.dow === 6 ? wkSplit.weekend : wkSplit.weekday;
    wk.ms += e.ms;
    wk.plays += 1;
    wk.days.add(e.dateKey);
    wk.artists.set(e.artist, (wk.artists.get(e.artist) ?? 0) + mVal);
    wk.tracks.set(e.trackKey, (wk.tracks.get(e.trackKey) ?? 0) + mVal);

    // Habit maps
    let tdSet = trackDaysMap.get(e.trackKey);
    if (!tdSet) {
      tdSet = new Set();
      trackDaysMap.set(e.trackKey, tdSet);
    }
    tdSet.add(e.dateKey);

    let adSet = artistDaysMap.get(e.artist);
    if (!adSet) {
      adSet = new Set();
      artistDaysMap.set(e.artist, adSet);
    }
    adSet.add(e.dateKey);

    let tm = trackMonthsMap.get(e.trackKey);
    if (!tm) {
      tm = new Map();
      trackMonthsMap.set(e.trackKey, tm);
    }
    tm.set(e.m, (tm.get(e.m) ?? 0) + 1);

    const tdKey = `${e.trackKey}|||${e.dateKey}`;
    let td = trackDayCount.get(tdKey);
    if (!td) {
      td = { track: e.track, artist: e.artist, dateKey: e.dateKey, plays: 0, ms: 0 };
      trackDayCount.set(tdKey, td);
    }
    td.plays += 1;
    td.ms += e.ms;

    if (e.reasonStart === 'clickrow' || e.reasonStart === 'playbtn') {
      let g = goToMap.get(e.trackKey);
      if (!g) {
        g = { track: e.track, artist: e.artist, count: 0 };
        goToMap.set(e.trackKey, g);
      }
      g.count += 1;
    }

    // Sessions & Back-to-Back
    const isNewSession = !prev || e.epoch - (prev.epoch + prev.ms) > SESSION_GAP;
    if (isNewSession) {
      if (curSession) sessions.push(curSession);
      curSession = {
        startEvent: e,
        endEvent: e,
        ms: e.ms,
        plays: 1,
        artists: new Map([[e.artist, e.ms]]),
        topArtist: e.artist,
      };
      flushAlbRun();
    } else if (curSession) {
      curSession.endEvent = e;
      curSession.ms += e.ms;
      curSession.plays += 1;
      curSession.artists.set(e.artist, (curSession.artists.get(e.artist) ?? 0) + e.ms);

      if (prev.trackKey === e.trackKey) {
        let ir = instantReplayMap.get(e.trackKey);
        if (!ir) {
          ir = { track: e.track, artist: e.artist, count: 0 };
          instantReplayMap.set(e.trackKey, ir);
        }
        ir.count += 1;
      } else {
        const pKey = `${prev.trackKey}>>>${e.trackKey}`;
        let pr = pairingsMap.get(pKey);
        if (!pr) {
          pr = { aTrack: prev.track, aArtist: prev.artist, bTrack: e.track, bArtist: e.artist, count: 0 };
          pairingsMap.set(pKey, pr);
        }
        pr.count += 1;
      }
    }

    // Full album run tracking
    if (e.album !== 'Unknown Album') {
      if (curAlbRun && curAlbRun.album === e.album && curAlbRun.artist === e.artist && !isNewSession) {
        curAlbRun.tracks.add(e.trackKey);
        curAlbRun.plays += 1;
        curAlbRun.ms += e.ms;
      } else {
        flushAlbRun();
        curAlbRun = {
          album: e.album,
          artist: e.artist,
          dateKey: e.dateKey,
          tracks: new Set([e.trackKey]),
          plays: 1,
          ms: e.ms,
        };
      }
    } else {
      flushAlbRun();
    }
  }

  if (curSession) sessions.push(curSession);
  flushAlbRun();

  // Longest Marathon
  let marathon: SessionInfo | null = sessions[0] ?? null;
  for (const s of sessions) {
    if (s.ms > (marathon?.ms ?? 0)) marathon = s;
  }
  if (marathon) {
    let topA = '';
    let topV = -1;
    for (const [k, v] of marathon.artists) {
      if (v > topV) {
        topV = v;
        topA = k;
      }
    }
    marathon.topArtist = topA;
  }

  // Active & Quiet Streaks
  const sortedDays = Array.from(daysMap.keys()).sort();
  let maxActiveStreak = 0;
  let curActive = 0;
  let maxQuietStreak = 0;
  for (let i = 0; i < sortedDays.length; i++) {
    if (i === 0) {
      curActive = 1;
    } else {
      const diff = daysBetween(sortedDays[i - 1], sortedDays[i]);
      if (diff === 1) {
        curActive++;
      } else {
        if (diff - 1 > maxQuietStreak) maxQuietStreak = diff - 1;
        curActive = 1;
      }
    }
    if (curActive > maxActiveStreak) maxActiveStreak = curActive;
  }

  // Consecutive-day streaks per track & artist
  const calcMaxStreak = (dateSet: Set<string>) => {
    const arr = Array.from(dateSet).sort();
    let best = 1;
    let cur = 1;
    let bestStart = arr[0];
    let bestEnd = arr[0];
    let curStart = arr[0];
    for (let i = 1; i < arr.length; i++) {
      if (daysBetween(arr[i - 1], arr[i]) === 1) {
        cur++;
        if (cur > best) {
          best = cur;
          bestStart = curStart;
          bestEnd = arr[i];
        }
      } else {
        cur = 1;
        curStart = arr[i];
      }
    }
    return { streak: best, start: bestStart, end: bestEnd };
  };

  const trackStreaks: TrackStreakItem[] = [];
  for (const [tk, dSet] of trackDaysMap) {
    if (dSet.size < 2) continue;
    const res = calcMaxStreak(dSet);
    if (res.streak >= 2) {
      const t = tracksMap.get(tk)!;
      trackStreaks.push({ track: t.track, artist: t.artist, ...res, plays: t.plays });
    }
  }
  trackStreaks.sort((a, b) => b.streak - a.streak || b.plays - a.plays);

  let topArtistStreak: ArtistStreakItem | null = null;
  for (const [artist, dSet] of artistDaysMap) {
    const res = calcMaxStreak(dSet);
    if (!topArtistStreak || res.streak > topArtistStreak.streak) {
      topArtistStreak = { artist, ...res };
    }
  }

  // Year-round staples
  const staples: StapleItem[] = [];
  for (const [tk, mMap] of trackMonthsMap) {
    const t = tracksMap.get(tk)!;
    staples.push({
      track: t.track,
      artist: t.artist,
      monthsCount: mMap.size,
      monthMap: mMap,
      plays: t.plays,
      ms: t.ms,
    });
  }
  staples.sort((a, b) => b.monthsCount - a.monthsCount || b.plays - a.plays);

  // Single-day binges
  const binges = Array.from(trackDayCount.values())
    .filter((x) => x.plays >= 2)
    .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
    .slice(0, 16);

  // Flash obsessions (>=5 plays, >=70% in one month)
  const flashObsessions: FlashObsessionItem[] = [];
  for (const t of tracksMap.values()) {
    if (t.plays < 5) continue;
    let peakM = '';
    let peakC = 0;
    for (const [mk, c] of t.monthCounts) {
      if (c > peakC) {
        peakC = c;
        peakM = mk;
      }
    }
    const share = peakC / t.plays;
    if (share >= 0.7) {
      flashObsessions.push({
        track: t.track,
        artist: t.artist,
        peakMonth: peakM,
        peakPlays: peakC,
        totalPlays: t.plays,
        share,
      });
    }
  }
  flashObsessions.sort((a, b) => b.peakPlays - a.peakPlays || b.share - a.share);

  // Longest comebacks
  const comebacks: ComebackItem[] = [];
  for (const t of tracksMap.values()) {
    if (t.dates.length < 2) continue;
    const uniq = Array.from(new Set(t.dates)).sort();
    let maxGap = 0;
    let fromD = '';
    let toD = '';
    for (let i = 1; i < uniq.length; i++) {
      const g = daysBetween(uniq[i - 1], uniq[i]);
      if (g > maxGap) {
        maxGap = g;
        fromD = uniq[i - 1];
        toD = uniq[i];
      }
    }
    if (maxGap >= 14) {
      comebacks.push({ track: t.track, artist: t.artist, gap: maxGap, fromD, toD, plays: t.plays });
    }
  }
  comebacks.sort((a, b) => b.gap - a.gap);

  // Session Openers & Closers
  const openersMap = new Map<string, CountItem>();
  const closersMap = new Map<string, CountItem>();
  for (const s of sessions) {
    const o = s.startEvent;
    const c = s.endEvent;
    let om = openersMap.get(o.trackKey);
    if (!om) {
      om = { track: o.track, artist: o.artist, count: 0 };
      openersMap.set(o.trackKey, om);
    }
    om.count++;

    let cm = closersMap.get(c.trackKey);
    if (!cm) {
      cm = { track: c.track, artist: c.artist, count: 0 };
      closersMap.set(c.trackKey, cm);
    }
    cm.count++;
  }

  // Never Skipped Hall of Fame
  const neverSkipped = Array.from(tracksMap.values())
    .filter((t) => t.plays >= 10 && t.done / t.plays >= 0.95)
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 10);

  // One-Hit Wonders vs Deep Cuts
  const oneHitWonders: OneHitItem[] = [];
  const deepCuts: DeepCutItem[] = [];
  for (const a of artistsMap.values()) {
    if (a.plays >= 5) {
      let maxT = '';
      let maxC = 0;
      for (const [tk, c] of a.tracks) {
        if (c > maxC) {
          maxC = c;
          maxT = tk.split('|||')[0];
        }
      }
      if (maxC / a.plays >= 0.8) {
        oneHitWonders.push({ artist: a.artist, hitTrack: maxT, share: maxC / a.plays, plays: a.plays });
      }
    }
    deepCuts.push({ artist: a.artist, uniqueTracks: a.tracks.size, plays: a.plays, ms: a.ms });
  }
  oneHitWonders.sort((a, b) => b.plays - a.plays);
  deepCuts.sort((a, b) => b.uniqueTracks - a.uniqueTracks || b.plays - a.plays);

  // Peak Listening Hour
  let peakHour = 0;
  let peakHVal = -1;
  for (let h = 0; h < 24; h++) {
    let sum = 0;
    for (let d = 0; d < 7; d++) {
      sum += filters.metric === 'time' ? rhythm[d][h].ms : rhythm[d][h].plays;
    }
    if (sum > peakHVal) {
      peakHVal = sum;
      peakHour = h;
    }
  }

  const months = Array.from(monthsMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  return {
    totalMs,
    totalPlays,
    completedPlays,
    shufflePlays,
    excludedSkips,
    uniqueTracks: tracksMap.size,
    uniqueArtists: artistsMap.size,
    activeDays: daysMap.size,
    firstEvent: events[0],
    lastEvent: events[events.length - 1],
    marathon,
    daysMap,
    sortedDays,
    maxActiveStreak,
    maxQuietStreak,
    months,
    rhythm,
    todBuckets,
    wkSplit,
    tracksMap,
    artistsMap,
    albumsMap,
    oneHitWonders: oneHitWonders.slice(0, 8),
    deepCuts: deepCuts.slice(0, 8),
    albumSessions: albumSessions.sort((a, b) => b.uniqueTracks - a.uniqueTracks || b.ms - a.ms).slice(0, 8),
    trackStreaks,
    topArtistStreak,
    staples: staples.slice(0, 14),
    binges,
    flashObsessions: flashObsessions.slice(0, 14),
    goTos: Array.from(goToMap.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    instantReplays: Array.from(instantReplayMap.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    comebacks: comebacks.slice(0, 14),
    openers: Array.from(openersMap.values()).sort((a, b) => b.count - a.count).slice(0, 5),
    closers: Array.from(closersMap.values()).sort((a, b) => b.count - a.count).slice(0, 5),
    neverSkipped,
    pairings: Array.from(pairingsMap.values()).sort((a, b) => b.count - a.count).slice(0, 10),
    peakHour,
  };
}
