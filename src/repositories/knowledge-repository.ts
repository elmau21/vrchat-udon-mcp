import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import { MarkdownParser } from '../parsers/markdown-parser.js';
import type { KnowledgeChunk, TemplateInfo } from '../types/index.js';

/**
 * Repository for knowledge base documents and search indexes.
 */
export class KnowledgeRepository {
  private chunks: KnowledgeChunk[] = [];
  private loaded = false;
  private readonly parser = new MarkdownParser();

  constructor(private readonly paths: string[]) {}

  /**
   * Loads all knowledge chunks from configured paths.
   */
  load(): KnowledgeChunk[] {
    if (this.loaded) return this.chunks;

    this.chunks = [];
    for (const path of this.paths) {
      this.chunks.push(...this.parser.readDirectory(path, path));
    }
    this.loaded = true;
    return this.chunks;
  }

  /**
   * Returns all loaded chunks, loading if necessary.
   */
  getAll(): KnowledgeChunk[] {
    return this.load();
  }

  /**
   * Filters chunks by category.
   */
  getByCategory(category: string): KnowledgeChunk[] {
    return this.getAll().filter((c) => c.category.toLowerCase() === category.toLowerCase());
  }

  /**
   * Filters example chunks only.
   */
  getExamples(): KnowledgeChunk[] {
    return this.getAll().filter((c) => c.isExample);
  }

  /**
   * Finds chunks related to a topic by title/tags/content.
   */
  findByTopic(topic: string): KnowledgeChunk[] {
    const lower = topic.toLowerCase();
    return this.getAll().filter(
      (c) =>
        c.title.toLowerCase().includes(lower) ||
        c.tags.some((t) => t.includes(lower)) ||
        c.content.toLowerCase().includes(lower),
    );
  }

  /**
   * Persists chunk index to disk for fast reload.
   */
  saveIndex(indexPath: string): void {
    mkdirSync(indexPath, { recursive: true });
    writeFileSync(join(indexPath, 'knowledge-index.json'), JSON.stringify(this.getAll(), null, 2));
  }

  /**
   * Loads chunk index from disk if available.
   */
  loadIndex(indexPath: string): boolean {
    const indexFile = join(indexPath, 'knowledge-index.json');
    if (!existsSync(indexFile)) return false;
    this.chunks = JSON.parse(readFileSync(indexFile, 'utf-8')) as KnowledgeChunk[];
    this.loaded = true;
    return true;
  }

  reload(): void {
    this.loaded = false;
    this.chunks = [];
    this.load();
  }
}

/**
 * Repository for UdonSharp code templates.
 */
export class TemplateRepository {
  private templates: TemplateInfo[] = [];
  private loaded = false;

  constructor(private readonly paths: string[]) {}

  load(): TemplateInfo[] {
    if (this.loaded) return this.templates;
    this.templates = [];

    for (const basePath of this.paths) {
      this.scanDirectory(basePath, basePath);
    }
    this.loaded = true;
    return this.templates;
  }

  getAll(): TemplateInfo[] {
    return this.load();
  }

  getById(id: string): TemplateInfo | undefined {
    return this.getAll().find((t) => t.id === id);
  }

  search(query: string): TemplateInfo[] {
    const lower = query.toLowerCase();
    return this.getAll().filter(
      (t) =>
        t.name.toLowerCase().includes(lower) ||
        t.description.toLowerCase().includes(lower) ||
        t.category.toLowerCase().includes(lower) ||
        t.tags.some((tag) => tag.includes(lower)),
    );
  }

  private scanDirectory(dirPath: string, basePath: string): void {
    try {
      const entries = readdirSync(dirPath);
      for (const entry of entries) {
        const fullPath = join(dirPath, entry);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
          this.scanDirectory(fullPath, basePath);
        } else if (extname(entry).toLowerCase() === '.cs') {
          this.templates.push(this.parseTemplate(fullPath, entry));
        }
      }
    } catch {
      // Directory may not exist
    }
  }

  private parseTemplate(filePath: string, fileName: string): TemplateInfo {
    const code = readFileSync(filePath, 'utf-8');
    const name = basename(fileName, '.cs');
    const id = name
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const descMatch = code.match(/\/\*\*\s*\n\s*\*\s*(.+?)\n/);
    const description = descMatch?.[1] ?? `UdonSharp template: ${name}`;
    const category = this.inferCategory(name);
    const tags = this.inferTags(name, code);

    return {
      id,
      name,
      description,
      category,
      tags,
      filePath,
      code,
      sdkVersion: '3.7.0',
    };
  }

  private inferCategory(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('door')) return 'interaction';
    if (lower.includes('pickup')) return 'interaction';
    if (lower.includes('elevator')) return 'movement';
    if (lower.includes('ui')) return 'ui';
    if (lower.includes('pool')) return 'optimization';
    if (lower.includes('persist')) return 'persistence';
    if (lower.includes('leaderboard')) return 'social';
    if (lower.includes('respawn')) return 'player';
    if (lower.includes('track')) return 'player';
    return 'general';
  }

  private inferTags(name: string, code: string): string[] {
    const tags = new Set<string>([name.toLowerCase()]);
    if (code.includes('[UdonSynced]')) tags.add('synced');
    if (code.includes('Networking.')) tags.add('networking');
    if (code.includes('Interact')) tags.add('interaction');
    return [...tags];
  }
}
