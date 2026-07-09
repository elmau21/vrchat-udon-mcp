import { describe, it, expect } from 'vitest';
import { MarkdownParser } from '../parsers/markdown-parser.js';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

describe('MarkdownParser', () => {
  const testDir = join(tmpdir(), 'udon-mcp-test-parser');

  it('parses markdown with frontmatter and headings', () => {
    mkdirSync(testDir, { recursive: true });
    const filePath = join(testDir, 'test.md');
    writeFileSync(
      filePath,
      `---
category: test
sdkVersion: 3.7.0
tags: test, example
---

# Main Title

## Section One

Content of section one with enough text.

## Section Two

\`\`\`csharp
public class Example : UdonSharpBehaviour { }
\`\`\`
`,
    );

    const parser = new MarkdownParser();
    const chunks = parser.parseFile(filePath, testDir);

    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks[0]?.category).toBe('test');
    expect(chunks[0]?.sdkVersion).toBe('3.7.0');
    expect(chunks.some((c) => c.isExample)).toBe(true);

    rmSync(testDir, { recursive: true, force: true });
  });

  it('chunks large content', () => {
    mkdirSync(testDir, { recursive: true });
    const filePath = join(testDir, 'large.md');
    const largeContent = '# Large\n\n' + 'word '.repeat(2000);
    writeFileSync(filePath, largeContent);

    const parser = new MarkdownParser();
    const chunks = parser.parseFile(filePath, testDir);

    expect(chunks.length).toBeGreaterThan(1);
    rmSync(testDir, { recursive: true, force: true });
  });
});
