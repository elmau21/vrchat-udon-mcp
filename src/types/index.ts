/** Supported SDK version identifier */
export type SdkVersion = string;

/** Severity levels for validation issues */
export type Severity = 'error' | 'warning' | 'info' | 'suggestion';

/** Sync mode types in VRChat */
export type SyncMode = 'None' | 'Continuous' | 'Manual' | 'OnChange';

/** Script generation types */
export type ScriptType =
  | 'door'
  | 'pickup'
  | 'elevator'
  | 'respawn'
  | 'object_pool'
  | 'persistence'
  | 'leaderboard'
  | 'interactable'
  | 'ui'
  | 'player_tracking'
  | 'vehicle'
  | 'inventory'
  | 'quest'
  | 'puzzle'
  | 'custom';

/** Knowledge document chunk */
export interface KnowledgeChunk {
  id: string;
  title: string;
  content: string;
  headings: string[];
  filePath: string;
  category: string;
  sdkVersion?: string;
  tags: string[];
  isExample: boolean;
  metadata: Record<string, string>;
}

/** Search result with ranking score */
export interface SearchResult {
  id: string;
  title: string;
  content: string;
  score: number;
  filePath: string;
  category: string;
  headings: string[];
  sdkVersion?: string;
  snippet: string;
}

/** Validation issue */
export interface ValidationIssue {
  severity: Severity;
  message: string;
  line?: number;
  column?: number;
  rule: string;
  suggestion?: string;
  code?: string;
}

/** Validation result */
export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  summary: {
    errors: number;
    warnings: number;
    suggestions: number;
  };
}

/** Sync recommendation */
export interface SyncRecommendation {
  variable: string;
  currentMode?: SyncMode;
  recommendedMode: SyncMode;
  reasoning: string;
  bandwidthEstimate: string;
  priority: 'high' | 'medium' | 'low';
}

/** Template metadata */
export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  filePath: string;
  code: string;
  sdkVersion: string;
}

/** Project analysis result */
export interface ProjectAnalysis {
  projectPath: string;
  unityVersion?: string;
  vrcSdkVersion?: string;
  udonSharpVersion?: string;
  packages: PackageInfo[];
  udonBehaviours: UdonBehaviourInfo[];
  recommendations: ProjectRecommendation[];
}

export interface PackageInfo {
  name: string;
  version: string;
}

export interface UdonBehaviourInfo {
  name: string;
  path: string;
  syncedVariables: SyncedVariableInfo[];
}

export interface SyncedVariableInfo {
  name: string;
  type: string;
  syncMode?: SyncMode;
}

export interface ProjectRecommendation {
  category: string;
  priority: 'high' | 'medium' | 'low';
  message: string;
  action?: string;
}

/** SDK feature info */
export interface SdkFeature {
  name: string;
  category: string;
  description: string;
  sdkVersion: string;
  status: 'stable' | 'beta' | 'deprecated' | 'removed';
  migrationNotes?: string;
}

/** Network architecture output */
export interface NetworkArchitecture {
  diagram: string;
  ownership: OwnershipInfo[];
  eventFlow: EventFlowInfo[];
  persistence: PersistenceInfo[];
  recommendations: string[];
}

export interface OwnershipInfo {
  object: string;
  owner: string;
  transferMode: string;
  notes: string;
}

export interface EventFlowInfo {
  event: string;
  source: string;
  targets: string[];
  networked: boolean;
  reliability: string;
}

export interface PersistenceInfo {
  key: string;
  storage: string;
  scope: string;
  notes: string;
}

/** Sync optimization suggestion */
export interface SyncOptimization {
  variable: string;
  currentType: string;
  suggestedType?: string;
  packingSuggestion?: string;
  estimatedSavings: string;
  reasoning: string;
}

/** Application configuration */
export interface AppConfig {
  sdkVersion: SdkVersion;
  language: string;
  knowledgePaths: string[];
  templatePaths: string[];
  indexPath: string;
  search: {
    fuzzy: number;
    headingWeight: number;
    exampleWeight: number;
    maxResults: number;
  };
}

/** Resource descriptor for MCP */
export interface ResourceDescriptor {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

/** Prompt template */
export interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
  variables: string[];
}

/** Fix result */
export interface FixResult {
  original: string;
  fixed: string;
  changes: FixChange[];
}

export interface FixChange {
  description: string;
  line?: number;
  before: string;
  after: string;
}

/** Topic explanation */
export interface TopicExplanation {
  topic: string;
  sdkVersion: string;
  explanation: string;
  examples: string[];
  caveats: string[];
  relatedTopics: string[];
  sources: string[];
}
