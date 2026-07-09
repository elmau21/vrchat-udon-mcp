import type { AppConfig } from '../types/index.js';
import { getConfig } from '../config/index.js';
import { KnowledgeRepository, TemplateRepository } from '../repositories/index.js';
import { SearchService, RankingService } from './search-service.js';
import { ValidationService } from '../validators/index.js';
import {
  FixService,
  SyncRecommendationService,
  SyncOptimizationService,
} from './fix-sync-service.js';
import { ScriptGeneratorService } from './generator-service.js';
import { ProjectAnalyzerService } from './project-analyzer.js';
import { SdkFeaturesService } from './sdk-features-service.js';
import {
  ExplanationService,
  NetworkArchitectureService,
} from './explanation-network-service.js';

/**
 * Dependency injection container for all services.
 */
export class ServiceContainer {
  readonly config: AppConfig;
  readonly knowledgeRepo: KnowledgeRepository;
  readonly templateRepo: TemplateRepository;
  readonly searchService: SearchService;
  readonly rankingService: RankingService;
  readonly validationService: ValidationService;
  readonly fixService: FixService;
  readonly syncRecommendationService: SyncRecommendationService;
  readonly syncOptimizationService: SyncOptimizationService;
  readonly scriptGenerator: ScriptGeneratorService;
  readonly projectAnalyzer: ProjectAnalyzerService;
  readonly sdkFeaturesService: SdkFeaturesService;
  readonly explanationService: ExplanationService;
  readonly networkArchitectureService: NetworkArchitectureService;

  private initialized = false;

  constructor(config?: AppConfig) {
    this.config = config ?? getConfig();
    this.knowledgeRepo = new KnowledgeRepository(this.config.knowledgePaths);
    this.templateRepo = new TemplateRepository(this.config.templatePaths);
    this.searchService = new SearchService(this.config.search);
    this.rankingService = new RankingService();
    this.validationService = new ValidationService();
    this.fixService = new FixService();
    this.syncRecommendationService = new SyncRecommendationService();
    this.syncOptimizationService = new SyncOptimizationService();
    this.scriptGenerator = new ScriptGeneratorService(this.templateRepo);
    this.projectAnalyzer = new ProjectAnalyzerService();
    this.sdkFeaturesService = new SdkFeaturesService();
    this.explanationService = new ExplanationService(this.knowledgeRepo);
    this.networkArchitectureService = new NetworkArchitectureService();
  }

  /**
   * Initializes repositories and builds search indexes.
   */
  initialize(): void {
    if (this.initialized) return;

    const loadedFromIndex = this.knowledgeRepo.loadIndex(this.config.indexPath);
    if (!loadedFromIndex) {
      this.knowledgeRepo.load();
    }

    const chunks = this.knowledgeRepo.getAll();
    this.searchService.buildIndex(chunks);
    this.templateRepo.load();
    this.initialized = true;
  }
}

let containerInstance: ServiceContainer | null = null;

export function getContainer(): ServiceContainer {
  if (!containerInstance) {
    containerInstance = new ServiceContainer();
    containerInstance.initialize();
  }
  return containerInstance;
}

export function resetContainer(): void {
  containerInstance = null;
}
