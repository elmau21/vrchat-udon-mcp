import { describe, it, expect, beforeEach } from 'vitest';
import { SearchService, RankingService } from '../services/search-service.js';
import type { KnowledgeChunk, AppConfig } from '../types/index.js';

const mockConfig: AppConfig['search'] = {
  fuzzy: 0.2,
  headingWeight: 2.0,
  exampleWeight: 1.5,
  maxResults: 20,
};

const mockChunks: KnowledgeChunk[] = [
  {
    id: '1',
    title: 'Networking Ownership',
    content: 'Only the owner can write synced variables using Networking.IsOwner',
    headings: ['Networking'],
    filePath: 'networking/ownership.md',
    category: 'networking',
    sdkVersion: '3.7.0',
    tags: ['networking', 'ownership'],
    isExample: false,
    metadata: {},
  },
  {
    id: '2',
    title: 'Door Example',
    content: 'public class DoorExample : UdonSharpBehaviour with Interact and UdonSynced',
    headings: ['Examples'],
    filePath: 'examples/door.md',
    category: 'examples',
    sdkVersion: '3.7.0',
    tags: ['door', 'example'],
    isExample: true,
    metadata: {},
  },
  {
    id: '3',
    title: 'UdonSharp Limitations',
    content: 'List Dictionary async await Coroutine are not supported in UdonSharp',
    headings: ['Constraints'],
    filePath: 'constraints/limitations.md',
    category: 'constraints',
    tags: ['constraints'],
    isExample: false,
    metadata: {},
  },
];

describe('SearchService', () => {
  let searchService: SearchService;

  beforeEach(() => {
    searchService = new SearchService(mockConfig);
    searchService.buildIndex(mockChunks);
  });

  it('finds results by keyword', () => {
    const results = searchService.search('networking ownership');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]?.title).toContain('Networking');
  });

  it('filters by category', () => {
    const results = searchService.search('door', { category: 'examples' });
    expect(results.every((r) => r.category === 'examples')).toBe(true);
  });

  it('filters examples only', () => {
    const results = searchService.search('door', { examplesOnly: true });
    expect(results.every((r) => r.category === 'examples' || r.title.includes('Door'))).toBe(true);
  });

  it('respects limit', () => {
    const results = searchService.search('UdonSharp', { limit: 1 });
    expect(results.length).toBeLessThanOrEqual(1);
  });
});

describe('RankingService', () => {
  it('boosts exact title matches', () => {
    const ranking = new RankingService();
    const results = [
      {
        id: '1',
        title: 'networking',
        content: 'test',
        score: 1,
        filePath: 'a.md',
        category: 'networking',
        headings: [],
        snippet: 'test',
      },
      {
        id: '2',
        title: 'Other Topic',
        content: 'networking info',
        score: 2,
        filePath: 'b.md',
        category: 'general',
        headings: [],
        snippet: 'test',
      },
    ];

    const ranked = ranking.rerank(results, 'networking');
    expect(ranked[0]?.title).toBe('networking');
  });
});
