import championSnapshot from '../../../data/fixtures/all-titles-champion.snapshot.json';
import { describe, expect, it } from 'vitest';
import { parseAppDataSnapshot } from '../src/index';

describe('snapshot fixtures', () => {
  it('accepts the champion fixture as a current schema snapshot', () => {
    const result = parseAppDataSnapshot(championSnapshot);

    if (!result.ok) {
      throw new Error(result.message);
    }

    expect(result.snapshot.schemaVersion).toBe(4);
    expect(championSnapshot.dailyReflections).toEqual([]);
  });
});
