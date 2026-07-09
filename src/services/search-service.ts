import MiniSearch from 'minisearch';
import type { KnowledgeChunk, SearchResult, AppConfig } from '../types/index.js';
import { createSnippet } from '../utils/index.js';

interface SearchDocument {
  id: string;
  title: string;
  content: string;
  headings: string;
  category: string;
  tags: string;
  sdkVersion: string;
  isExample: boolean;
  filePath: string;
}

/**
 * Search engine with keyword + fuzzy search, ranking, and SDK filtering.
 * Architecture supports future vector search extension.
 */
export class SearchService {
  private miniSearch: MiniSearch<SearchDocument> | null = null;
  private chunks: KnowledgeChunk[] = [];

  constructor(private readonly config: AppConfig['search']) {}

  /**
   * Builds the search index from knowledge chunks.
   */
  buildIndex(chunks: KnowledgeChunk[]): void {
    this.chunks = chunks;
    this.miniSearch = new MiniSearch<SearchDocument>({
      fields: ['title', 'content', 'headings', 'category', 'tags'],
      storeFields: ['title', 'content', 'filePath', 'category', 'sdkVersion', 'isExample'],
      searchOptions: {
        boost: { title: 3, headings: 2, category: 1.5, tags: 1.2 },
        fuzzy: this.config.fuzzy,
        prefix: true,
      },
    });

    const documents = chunks.map((chunk) => this.chunkToDocument(chunk));
    this.miniSearch.addAll(documents);
  }

  /**
   * Performs keyword/fuzzy search with optional filters.
   */
  search(
    query: string,
    options?: {
      sdkVersion?: string;
      category?: string;
      examplesOnly?: boolean;
      limit?: number;
    },
  ): SearchResult[] {
    if (!this.miniSearch || this.chunks.length === 0) return [];

    const limit = options?.limit ?? this.config.maxResults;
    const rawResults = this.miniSearch.search(query, { fuzzy: this.config.fuzzy });

    const results: SearchResult[] = [];
    for (const result of rawResults) {
      const chunk = this.chunks.find((c) => c.id === result.id);
      if (!chunk) continue;

      if (options?.sdkVersion && chunk.sdkVersion) {
        if (chunk.sdkVersion !== options.sdkVersion) continue;
      }
      if (options?.category && chunk.category.toLowerCase() !== options.category.toLowerCase()) {
        continue;
      }
      if (options?.examplesOnly && !chunk.isExample) continue;

      let score = result.score;
      if (chunk.headings.length > 0) score *= this.config.headingWeight;
      if (chunk.isExample) score *= this.config.exampleWeight;

      results.push({
        id: chunk.id,
        title: chunk.title,
        content: chunk.content,
        score,
        filePath: chunk.filePath,
        category: chunk.category,
        headings: chunk.headings,
        ...(chunk.sdkVersion !== undefined ? { sdkVersion: chunk.sdkVersion } : {}),
        snippet: createSnippet(chunk.content),
      });
    }

    return results.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * Hook for future vector search integration.
   */
  async vectorSearch(_query: string, _limit?: number): Promise<SearchResult[]> {
    return [];
  }

  private chunkToDocument(chunk: KnowledgeChunk): SearchDocument {
    return {
      id: chunk.id,
      title: chunk.title,
      content: chunk.content,
      headings: chunk.headings.join(' '),
      category: chunk.category,
      tags: chunk.tags.join(' '),
      sdkVersion: chunk.sdkVersion ?? '',
      isExample: chunk.isExample,
      filePath: chunk.filePath,
    };
  }
}

/**
 * Ranking utilities for search results.
 */
export class RankingService {
  /**
   * Re-ranks results by relevance signals.
   */
  rerank(results: SearchResult[], query: string): SearchResult[] {
    const terms = query.toLowerCase().split(/\s+/);
    return results
      .map((r) => {
        let boost = 1;
        const titleLower = r.title.toLowerCase();
        for (const term of terms) {
          if (titleLower === term) boost += 2;
          else if (titleLower.includes(term)) boost += 1;
        }
        if (r.category === 'constraints' || r.category === 'networking') boost += 0.5;
        return { ...r, score: r.score * boost };
      })
      .sort((a, b) => b.score - a.score);
  }
}
