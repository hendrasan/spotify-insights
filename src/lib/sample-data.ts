import type { ParsedFileSummary, RawStreamEvent } from './types';

interface CatalogTrack {
  track: string;
  artist: string;
  album: string;
  durationMs: number;
  neverSkip?: boolean;
}

const CATALOG: Record<string, CatalogTrack[]> = {
  'Sabrina Carpenter': [
    { track: 'Espresso', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 175459, neverSkip: true },
    { track: 'Please Please Please', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 186365, neverSkip: true },
    { track: 'Taste', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 157280 },
    { track: 'Juno', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 223192 },
    { track: 'Bed Chem', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 171870 },
    { track: 'Good Graces', artist: 'Sabrina Carpenter', album: "Short n' Sweet", durationMs: 185265 },
    { track: 'Feather', artist: 'Sabrina Carpenter', album: 'emails i cant send fwd:', durationMs: 185552 },
  ],
  'Billie Eilish': [
    { track: 'BIRDS OF A FEATHER', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 210373, neverSkip: true },
    { track: 'CHIHIRO', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 303440, neverSkip: true },
    { track: 'WILDFLOWER', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 261466, neverSkip: true },
    { track: 'LUNCH', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 179586 },
    { track: "L'AMOUR DE MA VIE", artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 333986 },
    { track: 'THE GREATEST', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 293013 },
    { track: 'BLUE', artist: 'Billie Eilish', album: 'HIT ME HARD AND SOFT', durationMs: 343120 },
  ],
  'Kendrick Lamar': [
    { track: 'luther (with sza)', artist: 'Kendrick Lamar', album: 'GNX', durationMs: 177598, neverSkip: true },
    { track: 'squabble up', artist: 'Kendrick Lamar', album: 'GNX', durationMs: 157992 },
    { track: 'tv off', artist: 'Kendrick Lamar', album: 'GNX', durationMs: 220690, neverSkip: true },
    { track: 'Not Like Us', artist: 'Kendrick Lamar', album: 'Not Like Us', durationMs: 274192 },
    { track: 'wacced out murals', artist: 'Kendrick Lamar', album: 'GNX', durationMs: 317092 },
    { track: 'reincarnated', artist: 'Kendrick Lamar', album: 'GNX', durationMs: 275765 },
    { track: 'All The Stars', artist: 'Kendrick Lamar', album: 'Black Panther The Album', durationMs: 232186 },
  ],
  'Frank Ocean': [
    { track: 'Nights', artist: 'Frank Ocean', album: 'Blonde', durationMs: 307151, neverSkip: true },
    { track: 'Pink + White', artist: 'Frank Ocean', album: 'Blonde', durationMs: 184516, neverSkip: true },
    { track: 'Ivy', artist: 'Frank Ocean', album: 'Blonde', durationMs: 249191, neverSkip: true },
    { track: 'Self Control', artist: 'Frank Ocean', album: 'Blonde', durationMs: 249667 },
    { track: 'White Ferrari', artist: 'Frank Ocean', album: 'Blonde', durationMs: 248807 },
    { track: 'Nikes', artist: 'Frank Ocean', album: 'Blonde', durationMs: 314075 },
    { track: 'Pyramids', artist: 'Frank Ocean', album: 'channel ORANGE', durationMs: 592920 },
    { track: 'Lost', artist: 'Frank Ocean', album: 'channel ORANGE', durationMs: 234093 },
  ],
  'The Weeknd': [
    { track: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', durationMs: 200040, neverSkip: true },
    { track: 'Save Your Tears', artist: 'The Weeknd', album: 'After Hours', durationMs: 215626 },
    { track: 'Out of Time', artist: 'The Weeknd', album: 'Dawn FM', durationMs: 214193, neverSkip: true },
    { track: 'Less Than Zero', artist: 'The Weeknd', album: 'Dawn FM', durationMs: 211814 },
    { track: 'Die For You', artist: 'The Weeknd', album: 'Starboy', durationMs: 260253 },
    { track: 'Starboy', artist: 'The Weeknd', album: 'Starboy', durationMs: 230453 },
  ],
  'Tame Impala': [
    { track: 'The Less I Know The Better', artist: 'Tame Impala', album: 'Currents', durationMs: 216320, neverSkip: true },
    { track: 'Let It Happen', artist: 'Tame Impala', album: 'Currents', durationMs: 467586, neverSkip: true },
    { track: 'Eventually', artist: 'Tame Impala', album: 'Currents', durationMs: 318591 },
    { track: 'Borderline', artist: 'Tame Impala', album: 'The Slow Rush', durationMs: 237800 },
    { track: 'Yes I\'m Changing', artist: 'Tame Impala', album: 'Currents', durationMs: 270680 },
    { track: 'New Person, Same Old Mistakes', artist: 'Tame Impala', album: 'Currents', durationMs: 363240 },
  ],
  'Chappell Roan': [
    { track: 'Good Luck, Babe!', artist: 'Chappell Roan', album: 'Good Luck, Babe!', durationMs: 218423, neverSkip: true },
    { track: 'Pink Pony Club', artist: 'Chappell Roan', album: 'The Rise and Fall of a Midwest Princess', durationMs: 258034 },
    { track: 'HOT TO GO!', artist: 'Chappell Roan', album: 'The Rise and Fall of a Midwest Princess', durationMs: 184841 },
    { track: 'Red Wine Supernova', artist: 'Chappell Roan', album: 'The Rise and Fall of a Midwest Princess', durationMs: 192721 },
    { track: 'Casual', artist: 'Chappell Roan', album: 'The Rise and Fall of a Midwest Princess', durationMs: 232786 },
  ],
  SZA: [
    { track: 'Snooze', artist: 'SZA', album: 'SOS', durationMs: 201800, neverSkip: true },
    { track: 'Kill Bill', artist: 'SZA', album: 'SOS', durationMs: 153946 },
    { track: 'Saturn', artist: 'SZA', album: 'SOS Deluxe: LANA', durationMs: 186191 },
    { track: 'Good Days', artist: 'SZA', album: 'SOS', durationMs: 279204 },
    { track: 'Shirt', artist: 'SZA', album: 'SOS', durationMs: 181840 },
  ],
  'Daft Punk': [
    { track: 'Instant Crush', artist: 'Daft Punk', album: 'Random Access Memories', durationMs: 337560, neverSkip: true },
    { track: 'Get Lucky', artist: 'Daft Punk', album: 'Random Access Memories', durationMs: 369626 },
    { track: 'Lose Yourself to Dance', artist: 'Daft Punk', album: 'Random Access Memories', durationMs: 353893 },
    { track: 'Something About Us', artist: 'Daft Punk', album: 'Discovery', durationMs: 232666 },
    { track: 'Digital Love', artist: 'Daft Punk', album: 'Discovery', durationMs: 301373 },
  ],
  'Olivia Rodrigo': [
    { track: 'vampire', artist: 'Olivia Rodrigo', album: 'GUTS', durationMs: 219724 },
    { track: 'bad idea right?', artist: 'Olivia Rodrigo', album: 'GUTS', durationMs: 184783 },
    { track: 'get him back!', artist: 'Olivia Rodrigo', album: 'GUTS', durationMs: 211141 },
    { track: 'lacy', artist: 'Olivia Rodrigo', album: 'GUTS', durationMs: 177133 },
  ],
};

// Artists with 1 dominant hit + minor track for realistic One-Hit Wonders
const ONE_HITS: CatalogTrack[] = [
  { track: 'Midnight City', artist: 'M83', album: "Hurry Up, We're Dreaming", durationMs: 243960, neverSkip: true },
  { track: 'Somebody That I Used to Know', artist: 'Gotye', album: 'Making Mirrors', durationMs: 244973 },
  { track: 'Riptide', artist: 'Vance Joy', album: 'Dream Your Life Away', durationMs: 204280 },
  { track: 'Heat Waves', artist: 'Glass Animals', album: 'Dreamland', durationMs: 238805 },
  { track: 'Kids', artist: 'MGMT', album: 'Oracular Spectacular', durationMs: 302840 },
  { track: 'Pumped Up Kicks', artist: 'Foster The People', album: 'Torches', durationMs: 239600 },
];

// Monthly artist weights so each month has a clear "era"
const MONTH_FEATURED: Array<{ lead: string; second: string; third: string }> = [
  { lead: 'Frank Ocean', second: 'The Weeknd', third: 'SZA' }, // Jan
  { lead: 'Frank Ocean', second: 'Daft Punk', third: 'SZA' }, // Feb
  { lead: 'Billie Eilish', second: 'Frank Ocean', third: 'Olivia Rodrigo' }, // Mar
  { lead: 'Billie Eilish', second: 'SZA', third: 'Tame Impala' }, // Apr
  { lead: 'Sabrina Carpenter', second: 'Billie Eilish', third: 'Chappell Roan' }, // May
  { lead: 'Sabrina Carpenter', second: 'Chappell Roan', third: 'The Weeknd' }, // Jun
  { lead: 'Chappell Roan', second: 'Sabrina Carpenter', third: 'Olivia Rodrigo' }, // Jul
  { lead: 'Chappell Roan', second: 'Tame Impala', third: 'Sabrina Carpenter' }, // Aug
  { lead: 'Tame Impala', second: 'Daft Punk', third: 'Billie Eilish' }, // Sep
  { lead: 'Tame Impala', second: 'The Weeknd', third: 'Frank Ocean' }, // Oct
  { lead: 'Kendrick Lamar', second: 'SZA', third: 'Tame Impala' }, // Nov
  { lead: 'Kendrick Lamar', second: 'Billie Eilish', third: 'Frank Ocean' }, // Dec
];

// Deterministic PRNG (Mulberry32)
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeEvent(
  epoch: number,
  item: CatalogTrack,
  opts: {
    ms?: number;
    shuffle?: boolean;
    reasonStart?: string;
    reasonEnd?: string;
    skipped?: boolean;
  } = {},
): RawStreamEvent {
  const ms = opts.ms ?? item.durationMs;
  const skipped = opts.skipped ?? ms < 30000;
  return {
    epoch,
    ms,
    track: item.track,
    artist: item.artist,
    album: item.album,
    trackKey: `${item.track}|||${item.artist}`,
    shuffle: opts.shuffle ?? true,
    skipped,
    reasonStart: opts.reasonStart ?? 'trackdone',
    reasonEnd: opts.reasonEnd ?? (skipped ? 'fwdbtn' : 'trackdone'),
    platform: 'web',
    sourceFile: 'Sample_Streaming_History_2025.json',
  };
}

export interface SampleArchiveResult {
  events: RawStreamEvent[];
  fileSummaries: ParsedFileSummary[];
}

export function generateSampleArchive(): SampleArchiveResult {
  const rand = createRng(20250917);
  const events: RawStreamEvent[] = [];
  const allArtists = Object.keys(CATALOG);

  const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const pickWeightedTrack = (artist: string): CatalogTrack => {
    const list = CATALOG[artist];
    // Bias toward earlier tracks in each artist's list
    const r = rand();
    if (r < 0.34) return list[0];
    if (r < 0.58) return list[Math.min(1, list.length - 1)];
    if (r < 0.76) return list[Math.min(2, list.length - 1)];
    return list[Math.floor(rand() * list.length)];
  };

  // Quiet vacation stretches (creates realistic active/quiet streaks)
  const isQuietDay = (month: number, day: number): boolean => {
    if (month === 3 && day >= 14 && day <= 20) return true; // 7-day spring break
    if (month === 8 && day >= 5 && day <= 9) return true; // 5-day quiet stretch
    if (month === 0 && day === 19) return true;
    if (month === 6 && day >= 22 && day <= 24) return true;
    return false;
  };

  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  for (let m = 0; m < 12; m++) {
    const era = MONTH_FEATURED[m];
    for (let day = 1; day <= daysInMonth[m]; day++) {
      if (isQuietDay(m, day)) continue;
      // Skip occasional random quiet days outside our main streak window (May–Jun)
      const inMainStreak = (m === 4 && day >= 10) || (m === 5 && day <= 22);
      if (!inMainStreak && rand() < 0.14) continue;

      const sessionsToday = rand() < 0.52 ? 2 : 1;
      for (let s = 0; s < sessionsToday; s++) {
        const startHour =
          s === 0
            ? 8 + Math.floor(rand() * 4) // 08:00–11:59
            : 18 + Math.floor(rand() * 5); // 18:00–22:59
        let cursor = Date.UTC(2025, m, day, startHour, Math.floor(rand() * 55), 0);

        // Monthly intensity bump in Jun & Nov
        const baseLen = m === 5 || m === 10 ? 7 + Math.floor(rand() * 7) : 4 + Math.floor(rand() * 6);

        for (let k = 0; k < baseLen; k++) {
          const r = rand();
          let track: CatalogTrack;
          if (r < 0.36) track = pickWeightedTrack(era.lead);
          else if (r < 0.58) track = pickWeightedTrack(era.second);
          else if (r < 0.72) track = pickWeightedTrack(era.third);
          else if (r < 0.80) track = pick(ONE_HITS);
          else track = pickWeightedTrack(pick(allArtists));

          // ~9% quick skips (except neverSkip signature tracks)
          const isQuickSkip = !track.neverSkip && rand() < 0.09;
          const isPartial = !isQuickSkip && !track.neverSkip && rand() < 0.08;
          const ms = isQuickSkip
            ? 4000 + Math.floor(rand() * 19000)
            : isPartial
              ? Math.floor(track.durationMs * (0.45 + rand() * 0.4))
              : track.durationMs;

          const reasonStart =
            k === 0
              ? rand() < 0.65
                ? 'clickrow'
                : 'playbtn'
              : rand() < 0.18
                ? 'clickrow'
                : 'trackdone';
          const reasonEnd = isQuickSkip ? 'fwdbtn' : isPartial ? 'endplay' : 'trackdone';

          events.push(
            makeEvent(cursor, track, {
              ms,
              shuffle: rand() < 0.58,
              reasonStart,
              reasonEnd,
              skipped: isQuickSkip,
            }),
          );
          cursor += ms + 2500 + Math.floor(rand() * 4000);
        }
      }
    }
  }

  // Inject crisp signature listening stories so every card has rich, realistic data:

  // 1. Consecutive 11-day streak on "BIRDS OF A FEATHER" in April
  const birds = CATALOG['Billie Eilish'][0];
  for (let d = 1; d <= 11; d++) {
    const t = Date.UTC(2025, 3, d, 9, 15, 0);
    events.push(makeEvent(t, birds, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
  }

  // 2. Consecutive 8-day streak on "Espresso" in June + single-day binge (9 plays on Jun 14)
  const espresso = CATALOG['Sabrina Carpenter'][0];
  for (let d = 10; d <= 17; d++) {
    const t = Date.UTC(2025, 5, d, 10, 5, 0);
    events.push(makeEvent(t, espresso, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
  }
  let bingeCursor = Date.UTC(2025, 5, 14, 15, 0, 0);
  for (let i = 0; i < 8; i++) {
    events.push(
      makeEvent(bingeCursor, espresso, {
        shuffle: false,
        reasonStart: i === 0 ? 'clickrow' : 'trackdone',
        reasonEnd: 'trackdone',
      }),
    );
    bingeCursor += espresso.durationMs + 2000;
  }

  // 3. Full-album sessions + signature back-to-back pairings
  const albumRuns: Array<{ month: number; day: number; hour: number; tracks: CatalogTrack[] }> = [
    { month: 0, day: 12, hour: 21, tracks: CATALOG['Frank Ocean'].slice(0, 6) },
    { month: 2, day: 21, hour: 20, tracks: CATALOG['Billie Eilish'].slice(0, 7) },
    { month: 5, day: 8, hour: 16, tracks: CATALOG['Sabrina Carpenter'].slice(0, 6) },
    { month: 8, day: 19, hour: 21, tracks: CATALOG['Tame Impala'].filter((t) => t.album === 'Currents') },
    { month: 10, day: 24, hour: 19, tracks: CATALOG['Kendrick Lamar'].filter((t) => t.album === 'GNX') },
  ];
  for (const run of albumRuns) {
    let cur = Date.UTC(2025, run.month, run.day, run.hour, 0, 0);
    run.tracks.forEach((tr, idx) => {
      events.push(
        makeEvent(cur, tr, {
          shuffle: false,
          reasonStart: idx === 0 ? 'clickrow' : 'trackdone',
          reasonEnd: 'trackdone',
        }),
      );
      cur += tr.durationMs + 1500;
    });
  }

  // 4. Recurring signature pairings (Ivy -> Pink + White, Let It Happen -> The Less I Know The Better)
  const ivy = CATALOG['Frank Ocean'][2];
  const pinkWhite = CATALOG['Frank Ocean'][1];
  const letItHappen = CATALOG['Tame Impala'][1];
  const lessIKnow = CATALOG['Tame Impala'][0];
  for (let i = 0; i < 9; i++) {
    const t1 = Date.UTC(2025, i % 11, 6 + (i % 15), 20, 30, 0);
    events.push(makeEvent(t1, ivy, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
    events.push(makeEvent(t1 + ivy.durationMs + 1500, pinkWhite, { shuffle: false, reasonStart: 'trackdone', reasonEnd: 'trackdone' }));
  }
  for (let i = 0; i < 7; i++) {
    const t2 = Date.UTC(2025, 2 + i, 11, 19, 0, 0);
    events.push(makeEvent(t2, letItHappen, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
    events.push(makeEvent(t2 + letItHappen.durationMs + 1500, lessIKnow, { shuffle: false, reasonStart: 'trackdone', reasonEnd: 'trackdone' }));
  }

  // 5. Longest Marathon (~3h 20m uninterrupted road-trip session on Oct 18)
  let marCursor = Date.UTC(2025, 9, 18, 13, 0, 0);
  const marathonPool = [
    ...CATALOG['Tame Impala'],
    ...CATALOG['Daft Punk'],
    ...CATALOG['Frank Ocean'].slice(0, 4),
    ...CATALOG['The Weeknd'].slice(0, 4),
  ];
  for (let i = 0; i < 42; i++) {
    const tr = marathonPool[i % marathonPool.length];
    events.push(
      makeEvent(marCursor, tr, {
        shuffle: true,
        reasonStart: i === 0 ? 'playbtn' : 'trackdone',
        reasonEnd: 'trackdone',
      }),
    );
    marCursor += tr.durationMs + 1800;
  }

  // 6. Flash obsessions: songs concentrated almost entirely in a single month
  const flashTracks: Array<{ month: number; count: number; track: CatalogTrack }> = [
    {
      month: 5, // Jun
      count: 14,
      track: { track: '360', artist: 'Charli xcx', album: 'BRAT', durationMs: 133805, neverSkip: true },
    },
    {
      month: 7, // Aug
      count: 12,
      track: { track: 'Die With A Smile', artist: 'Lady Gaga & Bruno Mars', album: 'Die With A Smile', durationMs: 251667, neverSkip: true },
    },
    {
      month: 9, // Oct
      count: 11,
      track: { track: 'APT.', artist: 'ROSÉ & Bruno Mars', album: 'rosie', durationMs: 169917, neverSkip: true },
    },
    {
      month: 2, // Mar
      count: 9,
      track: { track: 'End of Beginning', artist: 'Djo', album: 'DECIDE', durationMs: 159245, neverSkip: true },
    },
  ];
  for (const ft of flashTracks) {
    for (let i = 0; i < ft.count; i++) {
      const t = Date.UTC(2025, ft.month, 3 + (i % 20), 14 + (i % 6), 20, 0);
      events.push(makeEvent(t, ft.track, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
    }
    // Add 1–2 plays in a neighboring month so it shows realistic ~85-90% concentration instead of 100%
    const spilloverMonth = (ft.month + 1) % 12;
    events.push(makeEvent(Date.UTC(2025, spilloverMonth, 5, 16, 10, 0), ft.track, { shuffle: true }));
    if (ft.count >= 12) {
      events.push(makeEvent(Date.UTC(2025, spilloverMonth, 12, 18, 40, 0), ft.track, { shuffle: true }));
    }
  }

  // Extra burst on "tv off" in Nov 2025
  const tvOff = CATALOG['Kendrick Lamar'][2];
  for (let i = 0; i < 16; i++) {
    const t = Date.UTC(2025, 10, 2 + i, 17, 30, 0);
    events.push(makeEvent(t, tvOff, { shuffle: false, reasonStart: 'clickrow', reasonEnd: 'trackdone' }));
  }

  // 7. Dramatic Comeback: "Digital Love" played in Jan, then dormant until Nov
  const digitalLove = CATALOG['Daft Punk'][4];
  events.push(makeEvent(Date.UTC(2025, 0, 8, 21, 10, 0), digitalLove, { shuffle: false, reasonStart: 'clickrow' }));
  events.push(makeEvent(Date.UTC(2025, 10, 19, 22, 5, 0), digitalLove, { shuffle: false, reasonStart: 'clickrow' }));

  // Sort chronologically and deduplicate
  events.sort((a, b) => a.epoch - b.epoch);
  const deduped: RawStreamEvent[] = [];
  for (const ev of events) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.epoch === ev.epoch && prev.trackKey === ev.trackKey) continue;
    deduped.push(ev);
  }

  const summary: ParsedFileSummary = {
    id: 'sample-2025',
    name: 'Sample_Streaming_History_2025.json',
    sizeBytes: deduped.length * 480,
    kind: 'audio',
    yearLabel: '2025',
    partIndex: 0,
    totalRows: deduped.length,
    validMusicRows: deduped.length,
    nonMusicRows: 0,
    firstDate: new Date(deduped[0].epoch).toISOString().slice(0, 10),
    lastDate: new Date(deduped[deduped.length - 1].epoch).toISOString().slice(0, 10),
    included: true,
  };

  return { events: deduped, fileSummaries: [summary] };
}
