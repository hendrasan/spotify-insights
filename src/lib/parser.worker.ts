import { classifySpotifyFilename } from './file-utils';
import type { ParsedFileSummary, RawStreamEvent } from './types';

export interface ParseWorkerRequest {
  files: File[];
  includeVideo: boolean;
}

export type ParseWorkerMessage =
  | {
      type: 'progress';
      fileIndex: number;
      totalFiles: number;
      fileName: string;
      parsedRows: number;
    }
  | {
      type: 'done';
      events: RawStreamEvent[];
      fileSummaries: ParsedFileSummary[];
      duplicatesRemoved: number;
      ignoredNonJsonCount: number;
      skippedVideoCount: number;
    }
  | {
      type: 'error';
      message: string;
    };

interface SpotifyRawRecord {
  ts?: string;
  ms_played?: number;
  master_metadata_track_name?: string | null;
  master_metadata_album_artist_name?: string | null;
  master_metadata_album_album_name?: string | null;
  shuffle?: boolean | null;
  skipped?: boolean | null;
  reason_start?: string | null;
  reason_end?: string | null;
  platform?: string | null;
  endTime?: string;
  trackName?: string;
}

self.onmessage = async (event: MessageEvent<ParseWorkerRequest>) => {
  const { files, includeVideo } = event.data;

  try {
    const jsonFiles: File[] = [];
    let ignoredNonJsonCount = 0;

    for (const file of files) {
      if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
        jsonFiles.push(file);
      } else {
        ignoredNonJsonCount++;
      }
    }

    if (jsonFiles.length === 0) {
      const msg: ParseWorkerMessage = {
        type: 'error',
        message: 'No .json files found. Drop your Streaming_History_Audio_*.json files or the unzipped folder.',
      };
      self.postMessage(msg);
      return;
    }

    // Sort files by name for clean deterministic progress & summary order
    jsonFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    const combined: RawStreamEvent[] = [];
    const fileSummaries: ParsedFileSummary[] = [];
    let looksLikeBasicAccountData = false;
    let skippedVideoCount = 0;

    for (let fIdx = 0; fIdx < jsonFiles.length; fIdx++) {
      const file = jsonFiles[fIdx];
      const classified = classifySpotifyFilename(file.name);

      self.postMessage({
        type: 'progress',
        fileIndex: fIdx + 1,
        totalFiles: jsonFiles.length,
        fileName: file.name,
        parsedRows: combined.length,
      } satisfies ParseWorkerMessage);

      if (classified.kind === 'video' && !includeVideo) {
        skippedVideoCount++;
        fileSummaries.push({
          id: `${file.name}:${file.size}:${file.lastModified}`,
          name: file.name,
          sizeBytes: file.size,
          kind: 'video',
          yearLabel: classified.yearLabel,
          partIndex: classified.partIndex,
          totalRows: 0,
          validMusicRows: 0,
          nonMusicRows: 0,
          firstDate: null,
          lastDate: null,
          included: false,
        });
        continue;
      }

      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error(`"${file.name}" is not valid JSON.`);
      }

      if (!Array.isArray(parsed)) {
        // Silently skip unrelated JSON objects (e.g. if someone dropped an entire Spotify export with identity/prefs JSONs)
        if (jsonFiles.length > 1) {
          ignoredNonJsonCount++;
          continue;
        }
        throw new Error(`"${file.name}" does not contain a Spotify streaming history array.`);
      }

      const records = parsed as SpotifyRawRecord[];
      if (records.length > 0 && records[0]?.endTime && records[0]?.trackName && !records[0]?.ts) {
        looksLikeBasicAccountData = true;
      }

      let validMusicRows = 0;
      let nonMusicRows = 0;
      let minEpoch = Infinity;
      let maxEpoch = -Infinity;

      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        if (!r || !r.ts || typeof r.ms_played !== 'number') {
          nonMusicRows++;
          continue;
        }

        const trackRaw = r.master_metadata_track_name;
        const artistRaw = r.master_metadata_album_artist_name;
        if (!trackRaw || !artistRaw) {
          nonMusicRows++;
          continue;
        }

        const epoch = Date.parse(r.ts);
        if (Number.isNaN(epoch)) {
          nonMusicRows++;
          continue;
        }

        const track = String(trackRaw).trim();
        const artist = String(artistRaw).trim();
        const album = r.master_metadata_album_album_name
          ? String(r.master_metadata_album_album_name).trim()
          : 'Unknown Album';

        if (epoch < minEpoch) minEpoch = epoch;
        if (epoch > maxEpoch) maxEpoch = epoch;
        validMusicRows++;

        combined.push({
          epoch,
          ms: r.ms_played,
          track,
          artist,
          album,
          trackKey: `${track}|||${artist}`,
          shuffle: Boolean(r.shuffle),
          skipped: typeof r.skipped === 'boolean' ? r.skipped : null,
          reasonStart: r.reason_start ?? '',
          reasonEnd: r.reason_end ?? '',
          platform: r.platform ?? '',
          sourceFile: file.name,
        });
      }

      fileSummaries.push({
        id: `${file.name}:${file.size}:${file.lastModified}`,
        name: file.name,
        sizeBytes: file.size,
        kind: classified.kind,
        yearLabel: classified.yearLabel,
        partIndex: classified.partIndex,
        totalRows: records.length,
        validMusicRows,
        nonMusicRows,
        firstDate: Number.isFinite(minEpoch) ? new Date(minEpoch).toISOString().slice(0, 10) : null,
        lastDate: Number.isFinite(maxEpoch) ? new Date(maxEpoch).toISOString().slice(0, 10) : null,
        included: true,
      });
    }

    if (combined.length === 0) {
      if (looksLikeBasicAccountData) {
        throw new Error(
          'This looks like basic "Account data" (endTime / trackName). Request "Extended streaming history" for full analytics.',
        );
      }
      throw new Error('No valid Spotify Extended Streaming History music entries were found.');
    }

    // Sort chronologically and deduplicate exact overlapping plays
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

    self.postMessage({
      type: 'done',
      events: deduped,
      fileSummaries,
      duplicatesRemoved,
      ignoredNonJsonCount,
      skippedVideoCount,
    } satisfies ParseWorkerMessage);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse streaming history files.';
    self.postMessage({ type: 'error', message } satisfies ParseWorkerMessage);
  }
};
