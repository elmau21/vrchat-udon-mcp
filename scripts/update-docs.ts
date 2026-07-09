/**
 * Downloads/fetches VRChat Udon documentation into docs/ folder.
 * Run: pnpm update-docs
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const docsDir = join(__dirname, '../docs');
const sources = [
  {
    file: 'udonsharp-readme.md',
    url: 'https://raw.githubusercontent.com/vrchat-community/UdonSharp/master/README.md',
  },
  {
    file: 'creator-docs-udon.md',
    url: 'https://raw.githubusercontent.com/vrchat-community/creator-docs/main/Docs/docs/worlds/udon/index.md',
  },
];

async function fetchDoc(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

async function main(): Promise<void> {
  mkdirSync(docsDir, { recursive: true });

  let fetched = 0;
  for (const source of sources) {
    const content = await fetchDoc(source.url);
    if (content) {
      writeFileSync(join(docsDir, source.file), content, 'utf-8');
      console.log(`✓ Fetched: ${source.file}`);
      fetched++;
    } else {
      console.log(`✗ Failed to fetch: ${source.url}`);
    }
  }

  if (fetched === 0) {
    const placeholder = join(docsDir, 'README.md');
    if (!existsSync(placeholder)) {
      writeFileSync(
        placeholder,
        '# VRChat Udon Documentation\n\nRun `pnpm update-docs` with network access to fetch latest docs.\n',
        'utf-8',
      );
      console.log('Created placeholder docs/README.md');
    }
  }

  console.log(`\nDone. Fetched ${fetched}/${sources.length} documents.`);
  console.log('Run `pnpm build-index` to rebuild search indexes.');
}

main().catch(console.error);
