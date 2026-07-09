import type { ServiceContainer } from '../services/container.js';
import { formatJson } from '../utils/index.js';
import type {
  SearchDocsInput,
  ExplainTopicInput,
  SearchExamplesInput,
  ValidateUdonInput,
  FixUdonInput,
  RecommendSyncInput,
  GenerateScriptInput,
  AnalyzeProjectInput,
  SdkFeaturesInput,
  SearchTemplateInput,
  OptimizeSyncInput,
  GenerateNetworkArchitectureInput,
} from '../schemas/tools.js';

export function handleSearchDocs(container: ServiceContainer, input: SearchDocsInput): string {
  const results = container.searchService.search(input.query, {
    ...(input.sdkVersion !== undefined ? { sdkVersion: input.sdkVersion } : {}),
    ...(input.category !== undefined ? { category: input.category } : {}),
    limit: input.limit,
  });
  const ranked = container.rankingService.rerank(results, input.query);
  return formatJson({ query: input.query, count: ranked.length, results: ranked });
}

export function handleExplainTopic(container: ServiceContainer, input: ExplainTopicInput): string {
  const sdkVersion = input.sdkVersion ?? container.config.sdkVersion;
  const explanation = container.explanationService.explain(input.topic, sdkVersion, input.depth);
  return formatJson(explanation);
}

export function handleSearchExamples(container: ServiceContainer, input: SearchExamplesInput): string {
  const results = container.searchService.search(input.query, {
    ...(input.category !== undefined ? { category: input.category } : {}),
    examplesOnly: true,
    limit: input.limit,
  });
  return formatJson({ query: input.query, count: results.length, results });
}

export function handleValidateUdon(container: ServiceContainer, input: ValidateUdonInput): string {
  const sdkVersion = input.sdkVersion ?? container.config.sdkVersion;
  const result = container.validationService.validate(input.code, sdkVersion);
  return formatJson(result);
}

export function handleFixUdon(container: ServiceContainer, input: FixUdonInput): string {
  const sdkVersion = input.sdkVersion ?? container.config.sdkVersion;
  const result = container.fixService.fix(input.code, sdkVersion, input.issues);
  return formatJson(result);
}

export function handleRecommendSync(container: ServiceContainer, input: RecommendSyncInput): string {
  const recommendations = container.syncRecommendationService.recommend(input.code, input.context);
  return formatJson({ recommendations });
}

export function handleGenerateScript(container: ServiceContainer, input: GenerateScriptInput): string {
  const code = container.scriptGenerator.generate(
    input.type,
    input.name,
    input.requirements,
    input.sdkVersion ?? container.config.sdkVersion,
  );
  return formatJson({ type: input.type, name: input.name ?? 'Generated', code });
}

export function handleAnalyzeProject(container: ServiceContainer, input: AnalyzeProjectInput): string {
  const analysis = container.projectAnalyzer.analyze(input.projectPath);
  return formatJson(analysis);
}

export function handleSdkFeatures(container: ServiceContainer, input: SdkFeaturesInput): string {
  const features = container.sdkFeaturesService.getFeatures({
    sdkVersion: input.sdkVersion ?? container.config.sdkVersion,
    ...(input.category !== undefined ? { category: input.category } : {}),
    includeDeprecated: input.includeDeprecated,
  });
  return formatJson({ sdkVersion: input.sdkVersion ?? container.config.sdkVersion, features });
}

export function handleSearchTemplate(container: ServiceContainer, input: SearchTemplateInput): string {
  const templates = container.templateRepo.search(input.query);
  const filtered = input.category
    ? templates.filter((t) => t.category === input.category)
    : templates;
  const results = filtered.slice(0, input.limit).map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    category: t.category,
    tags: t.tags,
    sdkVersion: t.sdkVersion,
    codePreview: t.code.slice(0, 300),
  }));
  return formatJson({ query: input.query, count: results.length, templates: results });
}

export function handleOptimizeSync(container: ServiceContainer, input: OptimizeSyncInput): string {
  const optimizations = container.syncOptimizationService.optimize(input.code, input.playerCount);
  return formatJson({ playerCount: input.playerCount, optimizations });
}

export function handleGenerateNetworkArchitecture(
  container: ServiceContainer,
  input: GenerateNetworkArchitectureInput,
): string {
  const architecture = container.networkArchitectureService.generate(
    input.description,
    input.code,
    input.playerCount,
  );
  return formatJson(architecture);
}
