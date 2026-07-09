import { z } from 'zod';

export const SearchDocsSchema = z.object({
  query: z.string().min(1).describe('Search query for documentation'),
  sdkVersion: z.string().optional().describe('Filter by SDK version'),
  category: z.string().optional().describe('Filter by category'),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export const ExplainTopicSchema = z.object({
  topic: z.string().min(1).describe('Topic to explain'),
  sdkVersion: z.string().optional().describe('Target SDK version'),
  depth: z.enum(['brief', 'detailed', 'expert']).optional().default('detailed'),
});

export const SearchExamplesSchema = z.object({
  query: z.string().min(1).describe('Search query for examples'),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export const ValidateUdonSchema = z.object({
  code: z.string().min(1).describe('UdonSharp C# code to validate'),
  sdkVersion: z.string().optional(),
});

export const FixUdonSchema = z.object({
  code: z.string().min(1).describe('UdonSharp C# code to fix'),
  sdkVersion: z.string().optional(),
  issues: z.array(z.string()).optional().describe('Specific issues to fix'),
});

export const RecommendSyncSchema = z.object({
  code: z.string().min(1).describe('UdonSharp code with synced variables'),
  context: z.string().optional().describe('Usage context description'),
});

export const GenerateScriptSchema = z.object({
  type: z
    .enum([
      'door',
      'pickup',
      'elevator',
      'respawn',
      'object_pool',
      'persistence',
      'leaderboard',
      'interactable',
      'ui',
      'player_tracking',
      'vehicle',
      'inventory',
      'quest',
      'puzzle',
      'custom',
    ])
    .describe('Script type to generate'),
  name: z.string().optional().describe('Behaviour class name'),
  requirements: z.string().optional().describe('Additional requirements'),
  sdkVersion: z.string().optional(),
});

export const AnalyzeProjectSchema = z.object({
  projectPath: z.string().min(1).describe('Path to Unity project root'),
});

export const SdkFeaturesSchema = z.object({
  sdkVersion: z.string().optional(),
  category: z.string().optional(),
  includeDeprecated: z.boolean().optional().default(true),
});

export const SearchTemplateSchema = z.object({
  query: z.string().min(1).describe('Template search query'),
  category: z.string().optional(),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export const OptimizeSyncSchema = z.object({
  code: z.string().min(1).describe('Code with synced variables'),
  playerCount: z.number().int().min(1).max(80).optional().default(16),
});

export const GenerateNetworkArchitectureSchema = z.object({
  description: z.string().min(1).describe('Description of the world/system'),
  code: z.string().optional().describe('Optional UdonSharp code for analysis'),
  playerCount: z.number().int().min(1).max(80).optional().default(16),
});

export type SearchDocsInput = z.infer<typeof SearchDocsSchema>;
export type ExplainTopicInput = z.infer<typeof ExplainTopicSchema>;
export type SearchExamplesInput = z.infer<typeof SearchExamplesSchema>;
export type ValidateUdonInput = z.infer<typeof ValidateUdonSchema>;
export type FixUdonInput = z.infer<typeof FixUdonSchema>;
export type RecommendSyncInput = z.infer<typeof RecommendSyncSchema>;
export type GenerateScriptInput = z.infer<typeof GenerateScriptSchema>;
export type AnalyzeProjectInput = z.infer<typeof AnalyzeProjectSchema>;
export type SdkFeaturesInput = z.infer<typeof SdkFeaturesSchema>;
export type SearchTemplateInput = z.infer<typeof SearchTemplateSchema>;
export type OptimizeSyncInput = z.infer<typeof OptimizeSyncSchema>;
export type GenerateNetworkArchitectureInput = z.infer<typeof GenerateNetworkArchitectureSchema>;
