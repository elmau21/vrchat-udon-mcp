import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppConfig } from '../types/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = resolve(__dirname, '../../config.json');

/**
 * Loads application configuration from config.json with defaults.
 */
export function loadConfig(configPath?: string): AppConfig {
  const path = configPath ?? process.env.UDON_MCP_CONFIG ?? DEFAULT_CONFIG_PATH;
  const rootDir = resolve(dirname(path));

  if (!existsSync(path)) {
    return getDefaultConfig(rootDir);
  }

  const raw = JSON.parse(readFileSync(path, 'utf-8')) as Partial<AppConfig>;
  const defaults = getDefaultConfig(rootDir);

  return {
    sdkVersion: raw.sdkVersion ?? defaults.sdkVersion,
    language: raw.language ?? defaults.language,
    knowledgePaths: (raw.knowledgePaths ?? defaults.knowledgePaths).map((p) =>
      resolve(rootDir, p),
    ),
    templatePaths: (raw.templatePaths ?? defaults.templatePaths).map((p) => resolve(rootDir, p)),
    indexPath: resolve(rootDir, raw.indexPath ?? defaults.indexPath),
    search: {
      fuzzy: raw.search?.fuzzy ?? defaults.search.fuzzy,
      headingWeight: raw.search?.headingWeight ?? defaults.search.headingWeight,
      exampleWeight: raw.search?.exampleWeight ?? defaults.search.exampleWeight,
      maxResults: raw.search?.maxResults ?? defaults.search.maxResults,
    },
  };
}

function getDefaultConfig(rootDir: string): AppConfig {
  return {
    sdkVersion: '3.7.0',
    language: 'es',
    knowledgePaths: [resolve(rootDir, 'src/knowledge'), resolve(rootDir, 'docs')],
    templatePaths: [resolve(rootDir, 'src/templates')],
    indexPath: resolve(rootDir, 'data/indexes'),
    search: {
      fuzzy: 0.2,
      headingWeight: 2.0,
      exampleWeight: 1.5,
      maxResults: 20,
    },
  };
}

/**
 * Singleton config instance for the application lifecycle.
 */
let configInstance: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!configInstance) {
    configInstance = loadConfig();
  }
  return configInstance;
}

export function resetConfig(): void {
  configInstance = null;
}
