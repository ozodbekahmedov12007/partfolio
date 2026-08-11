import { describe, expect, it } from 'vitest';
import { sumProjectStats } from './analytics';

describe('sumProjectStats', () => {
  it('sums views and likes across projects', () => {
    expect(
      sumProjectStats([
        { views: 10, likes: 1 },
        { views: 5, likes: 4 },
      ]),
    ).toEqual({ totalProjectViews: 15, totalProjectLikes: 5 });
  });

  it('returns zeros when there are no projects', () => {
    expect(sumProjectStats([])).toEqual({ totalProjectViews: 0, totalProjectLikes: 0 });
  });
});
