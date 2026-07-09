import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, basename, extname } from 'node:path';
import type { KnowledgeChunk } from '../types/index.js';

const CHUNK_MAX_SIZE = 1500;
const CHUNK_OVERLAP = 200;

/**
 * Parses markdown files recursively and produces searchable chunks.
 */
export class MarkdownParser {
  /**
   * Recursively reads all markdown files from a directory.
   */
  readDirectory(dirPath: string, basePath?: string): KnowledgeChunk[] {
    const base = basePath ?? dirPath;
    const chunks: KnowledgeChunk[] = [];

    try {
      const entries = readdirSync(dirPath);
      for (const entry of entries) {
        const fullPath = join(dirPath, entry);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
          chunks.push(...this.readDirectory(fullPath, base));
        } else if (extname(entry).toLowerCase() === '.md') {
          chunks.push(...this.parseFile(fullPath, base));
        }
      }
    } catch {
      // Directory may not exist yet
    }

    return chunks;
  }

  /**
   * Parses a single markdown file into chunks.
   */
  parseFile(filePath: string, basePath: string): KnowledgeChunk[] {
    const content = readFileSync(filePath, 'utf-8');
    const relativePath = relative(basePath, filePath);
    const metadata = this.extractFrontmatter(content);
    const body = this.stripFrontmatter(content);
    const category = this.inferCategory(relativePath, metadata);
    const tags = this.extractTags(body, metadata);
    const isExample = this.isExampleFile(relativePath, body);
    const sdkVersion = metadata.sdkVersion ?? metadata['sdk-version'];

    const sections = this.splitByHeadings(body);
    const chunks: KnowledgeChunk[] = [];

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      if (!section) continue;
      const subChunks = this.chunkContent(section.content);

      for (let j = 0; j < subChunks.length; j++) {
        const sub = subChunks[j];
        if (!sub) continue;
        const id = `${relativePath}#${i}-${j}`.replace(/[/\\]/g, '-');
        chunks.push({
          id,
          title: section.heading || basename(filePath, '.md'),
          content: sub,
          headings: section.parentHeadings,
          filePath: relativePath,
          category,
          sdkVersion,
          tags,
          isExample,
          metadata,
        });
      }
    }

    return chunks;
  }

  private extractFrontmatter(content: string): Record<string, string> {
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match?.[1]) return {};

    const metadata: Record<string, string> = {};
    for (const line of match[1].split('\n')) {
      const kv = line.match(/^(\w[\w-]*):\s*(.+)$/);
      if (kv?.[1] && kv[2]) {
        metadata[kv[1]] = kv[2].replace(/^["']|["']$/g, '').trim();
      }
    }
    return metadata;
  }

  private stripFrontmatter(content: string): string {
    return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  }

  private inferCategory(relativePath: string, metadata: Record<string, string>): string {
    if (metadata.category) return metadata.category;
    const parts = relativePath.split(/[/\\]/);
    return parts.length > 1 ? (parts[0] ?? 'general') : 'general';
  }

  private extractTags(body: string, metadata: Record<string, string>): string[] {
    const tags = new Set<string>();
    if (metadata.tags) {
      metadata.tags.split(',').forEach((t) => tags.add(t.trim().toLowerCase()));
    }
    const tagMatch = body.match(/tags?:\s*\[([^\]]+)\]/i);
    if (tagMatch?.[1]) {
      tagMatch[1].split(',').forEach((t) => tags.add(t.trim().toLowerCase()));
    }
    return [...tags];
  }

  private isExampleFile(relativePath: string, body: string): boolean {
    const lower = relativePath.toLowerCase();
    return (
      lower.includes('example') ||
      lower.includes('pattern') ||
      body.includes('```csharp') ||
      body.includes('UdonSharpBehaviour')
    );
  }

  private splitByHeadings(
    body: string,
  ): Array<{ heading: string; content: string; parentHeadings: string[] }> {
    const lines = body.split('\n');
    const sections: Array<{ heading: string; content: string; parentHeadings: string[] }> = [];
    let currentHeading = '';
    let currentContent: string[] = [];
    const headingStack: Array<{ level: number; text: string }> = [];

    const flush = (): void => {
      if (currentContent.length > 0 || currentHeading) {
        sections.push({
          heading: currentHeading || 'Introduction',
          content: currentContent.join('\n').trim(),
          parentHeadings: headingStack.map((h) => h.text),
        });
      }
    };

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch?.[1] && headingMatch[2]) {
        flush();
        const level = headingMatch[1].length;
        const text = headingMatch[2].trim();
        while (headingStack.length > 0) {
          const last = headingStack[headingStack.length - 1];
          if (last && last.level >= level) headingStack.pop();
          else break;
        }
        headingStack.push({ level, text });
        currentHeading = text;
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }
    flush();

    if (sections.length === 0) {
      sections.push({ heading: 'Content', content: body.trim(), parentHeadings: [] });
    }

    return sections.filter((s) => s.content.length > 0);
  }

  private chunkContent(content: string): string[] {
    if (content.length <= CHUNK_MAX_SIZE) return [content];

    const chunks: string[] = [];
    let start = 0;
    while (start < content.length) {
      let end = Math.min(start + CHUNK_MAX_SIZE, content.length);
      if (end < content.length) {
        const breakPoint = content.lastIndexOf('\n\n', end);
        if (breakPoint > start + CHUNK_MAX_SIZE / 2) end = breakPoint;
      }
      const chunk = content.slice(start, end).trim();
      if (chunk.length > 0) chunks.push(chunk);
      if (end >= content.length) break;
      start = Math.max(end - CHUNK_OVERLAP, start + 1);
    }
    return chunks;
  }
}
