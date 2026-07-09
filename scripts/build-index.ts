/**
 * Rebuilds search indexes from knowledge base and docs.
 * Run: pnpm build-index
 */
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config/loader.js';
import { KnowledgeRepository } from '../src/repositories/knowledge-repository.js';
import { SearchService } from '../src/services/search-service.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const config = loadConfig(join(__dirname, '../config.json'));
  mkdirSync(config.indexPath, { recursive: true });

  const repo = new KnowledgeRepository(config.knowledgePaths);
  repo.reload();
  const chunks = repo.getAll();

  repo.saveIndex(config.indexPath);

  const search = new SearchService(config.search);
  search.buildIndex(chunks);

  console.log(`✓ Indexed ${chunks.length} knowledge chunks`);
  console.log(`✓ Index saved to ${config.indexPath}`);
  console.log('Categories:', [...new Set(chunks.map((c) => c.category))].join(', '));
}

main().catch(console.error);
