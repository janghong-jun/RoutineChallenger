import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseAppDataSnapshot } from '../src/index';

const championSnapshotPath = fileURLToPath(
  new URL('../../../data/fixtures/all-titles-champion.snapshot.json', import.meta.url)
);

describe('snapshot fixtures', () => {
  it('accepts the champion fixture as a current schema snapshot', () => {
    const snapshot = JSON.parse(readFileSync(championSnapshotPath, 'utf8')) as Record<
      string,
      unknown
    >;
    const result = parseAppDataSnapshot(snapshot);

    if (!result.ok) {
      throw new Error(result.message);
    }

    expect(result.snapshot.schemaVersion).toBe(4);
    expect(snapshot.dailyReflections).toEqual([]);
  });
});
