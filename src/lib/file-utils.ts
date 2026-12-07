import type { ParsedFileSummary, SplitFileHint, SpotifyFileKind } from './types';

export interface ClassifiedFilename {
  kind: SpotifyFileKind;
  yearLabel: string | null;
  partIndex: number | null;
}

/**
 * Classifies Spotify Extended Streaming History filenames including split parts:
 * - Streaming_History_Audio_2021.json -> audio, year 2021, part 0
 * - Streaming_History_Audio_2021_1.json -> audio, year 2021, part 1
 * - Streaming_History_Audio_2018-2020_0.json -> audio, year 2018–2020, part 0
 * - Streaming_History_Video_2026.json -> video, year 2026, part 0
 * - endsong_0.json -> audio, legacy format, part 0
 */
export function classifySpotifyFilename(filename: string): ClassifiedFilename {
  const base = filename.split('/').pop() ?? filename;

  const audioMatch = base.match(
    /^Streaming_History_Audio_(\d{4}(?:-\d{4})?)(?:_(\d+))?\.json$/i,
  );
  if (audioMatch) {
    return {
      kind: 'audio',
      yearLabel: audioMatch[1].replace('-', '–'),
      partIndex: audioMatch[2] !== undefined ? Number(audioMatch[2]) : 0,
    };
  }

  const videoMatch = base.match(
    /^Streaming_History_Video_(\d{4}(?:-\d{4})?)(?:_(\d+))?\.json$/i,
  );
  if (videoMatch) {
    return {
      kind: 'video',
      yearLabel: videoMatch[1].replace('-', '–'),
      partIndex: videoMatch[2] !== undefined ? Number(videoMatch[2]) : 0,
    };
  }

  const legacyMatch = base.match(/^endsong_(\d+)\.json$/i);
  if (legacyMatch) {
    return {
      kind: 'audio',
      yearLabel: null,
      partIndex: Number(legacyMatch[1]),
    };
  }

  return {
    kind: 'other_json',
    yearLabel: null,
    partIndex: null,
  };
}

/**
 * Inspects loaded files for split-year gaps (e.g. uploaded 2021_1.json without 2021.json,
 * or uploaded a large ~12MB 2021.json that ends early in the year without a _1 part).
 */
export function analyzeSplitFileHints(files: ParsedFileSummary[]): SplitFileHint[] {
  const hints: SplitFileHint[] = [];
  const audioByYear = new Map<string, ParsedFileSummary[]>();

  for (const f of files) {
    if (!f.included || f.kind !== 'audio' || !f.yearLabel || f.yearLabel.includes('–')) continue;
    const list = audioByYear.get(f.yearLabel) ?? [];
    list.push(f);
    audioByYear.set(f.yearLabel, list);
  }

  for (const [year, group] of audioByYear) {
    const parts = new Set(group.map((g) => g.partIndex ?? 0));

    // Case 1: User uploaded *_1.json (or *_2.json) without the base year file
    if (!parts.has(0) && Array.from(parts).some((p) => p > 0)) {
      hints.push({
        id: `missing-base-${year}`,
        year,
        message: `You loaded a split part for ${year} without Streaming_History_Audio_${year}.json. Add the base file for the full year.`,
      });
      continue;
    }

    // Case 2: User uploaded only the base file, it's near Spotify's ~12MB/16k row split ceiling,
    // and its last date stops noticeably before Dec 25 (excluding current calendar year)
    const currentYear = new Date().getFullYear();
    if (parts.size === 1 && parts.has(0) && Number(year) < currentYear) {
      const base = group[0];
      const looksAtCap = base.sizeBytes >= 10 * 1024 * 1024 || base.totalRows >= 14500;
      const lastDate = base.lastDate;
      if (looksAtCap && lastDate && lastDate.startsWith(`${year}-`)) {
        const [, mm, dd] = lastDate.split('-').map(Number);
        if (mm < 12 || (mm === 12 && dd < 25)) {
          hints.push({
            id: `possible-overflow-${year}`,
            year,
            message: `${base.name} stops on ${lastDate} near Spotify's split size limit. Check your folder for Streaming_History_Audio_${year}_1.json.`,
          });
        }
      }
    }
  }

  return hints.sort((a, b) => b.year.localeCompare(a.year));
}

/**
 * Recursively collects File objects from a DataTransfer drop event,
 * supporting both individual/multiple files AND whole folders.
 */
export async function extractFilesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  const items = dt.items;
  if (!items || items.length === 0) {
    return Array.from(dt.files ?? []);
  }

  const collected: File[] = [];
  const entries: FileSystemEntry[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind !== 'file') continue;
    const entry = item.webkitGetAsEntry?.();
    if (entry) {
      entries.push(entry);
    } else {
      const f = item.getAsFile();
      if (f) collected.push(f);
    }
  }

  async function walkEntry(entry: FileSystemEntry): Promise<void> {
    if (entry.isFile) {
      const file = await new Promise<File | null>((resolve) => {
        (entry as FileSystemFileEntry).file(
          (f) => resolve(f),
          () => resolve(null),
        );
      });
      if (file) collected.push(file);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      // readEntries returns batches (often 100 at a time); loop until empty
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve) => {
          reader.readEntries(
            (res) => resolve(res),
            () => resolve([]),
          );
        });
        if (!batch.length) break;
        for (const child of batch) {
          await walkEntry(child);
        }
      }
    }
  }

  for (const entry of entries) {
    await walkEntry(entry);
  }

  return collected;
}
