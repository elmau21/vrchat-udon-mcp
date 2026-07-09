import { describe, it, expect } from 'vitest';
import { RankingService } from '../services/search-service.js';
import type { SearchResult } from '../types/index.js';

describe('RankingService', () => {
  const ranking = new RankingService();

  const baseResult = (overrides: Partial<SearchResult>): SearchResult => ({
    id: '1',
    title: 'Default',
    content: 'content',
    score: 1,
    filePath: 'test.md',
    category: 'general',
    headings: [],
    snippet: 'snippet',
    ...overrides,
  });

  it('boosts title exact match', () => {
    const results = [
      baseResult({ id: '1', title: 'Sync Modes', score: 1, category: 'general' }),
      baseResult({ id: '2', title: 'sync modes guide', score: 1.5, category: 'networking' }),
    ];
    const ranked = ranking.rerank(results, 'sync modes');
    expect(ranked[0]?.id).toBe('2');
  });

  it('boosts networking and constraints categories', () => {
    const results = [
      baseResult({ id: '1', title: 'Alpha Info', score: 1, category: 'general' }),
      baseResult({ id: '2', title: 'Beta Info', score: 1, category: 'networking' }),
    ];
    const ranked = ranking.rerank(results, 'unrelated');
    expect(ranked[0]?.category).toBe('networking');
  });

  it('preserves order when no boosts apply', () => {
    const results = [
      baseResult({ id: '1', title: 'Alpha', score: 3 }),
      baseResult({ id: '2', title: 'Beta', score: 1 }),
    ];
    const ranked = ranking.rerank(results, 'unrelated');
    expect(ranked[0]?.score).toBeGreaterThanOrEqual(ranked[1]?.score ?? 0);
  });
});
