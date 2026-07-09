import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServiceContainer } from '../services/container.js';
import {
  SearchDocsSchema,
  ExplainTopicSchema,
  SearchExamplesSchema,
  ValidateUdonSchema,
  FixUdonSchema,
  RecommendSyncSchema,
  GenerateScriptSchema,
  AnalyzeProjectSchema,
  SdkFeaturesSchema,
  SearchTemplateSchema,
  OptimizeSyncSchema,
  GenerateNetworkArchitectureSchema,
} from '../schemas/tools.js';
import {
  handleSearchDocs,
  handleExplainTopic,
  handleSearchExamples,
  handleValidateUdon,
  handleFixUdon,
  handleRecommendSync,
  handleGenerateScript,
  handleAnalyzeProject,
  handleSdkFeatures,
  handleSearchTemplate,
  handleOptimizeSync,
  handleGenerateNetworkArchitecture,
} from './handlers.js';

/**
 * Registers all MCP tools on the server.
 */
export function registerTools(server: McpServer, container: ServiceContainer): void {
  server.tool(
    'search_docs',
    'Search VRChat Udon documentation with keyword and fuzzy matching',
    SearchDocsSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleSearchDocs(container, SearchDocsSchema.parse(input)) }],
    }),
  );

  server.tool(
    'explain_topic',
    'Get detailed explanation of a Udon/VRChat topic with examples and caveats',
    ExplainTopicSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleExplainTopic(container, ExplainTopicSchema.parse(input)) }],
    }),
  );

  server.tool(
    'search_examples',
    'Search UdonSharp code examples and patterns',
    SearchExamplesSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleSearchExamples(container, SearchExamplesSchema.parse(input)) }],
    }),
  );

  server.tool(
    'validate_udon',
    'Validate UdonSharp C# code for unsupported features, networking, and performance issues',
    ValidateUdonSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleValidateUdon(container, ValidateUdonSchema.parse(input)) }],
    }),
  );

  server.tool(
    'fix_udon',
    'Auto-fix common UdonSharp code issues (List->DataList, Coroutine->SendCustomEventDelayedSeconds, etc.)',
    FixUdonSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleFixUdon(container, FixUdonSchema.parse(input)) }],
    }),
  );

  server.tool(
    'recommend_sync',
    'Recommend sync modes for UdonSynced variables with bandwidth estimates',
    RecommendSyncSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleRecommendSync(container, RecommendSyncSchema.parse(input)) }],
    }),
  );

  server.tool(
    'generate_script',
    'Generate complete UdonSharp scripts by type (door, pickup, elevator, etc.)',
    GenerateScriptSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleGenerateScript(container, GenerateScriptSchema.parse(input)) }],
    }),
  );

  server.tool(
    'analyze_project',
    'Analyze Unity VRChat project for SDK versions, packages, and improvements',
    AnalyzeProjectSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleAnalyzeProject(container, AnalyzeProjectSchema.parse(input)) }],
    }),
  );

  server.tool(
    'sdk_features',
    'Get SDK APIs, breaking changes, deprecated features, and migration notes',
    SdkFeaturesSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleSdkFeatures(container, SdkFeaturesSchema.parse(input)) }],
    }),
  );

  server.tool(
    'search_template',
    'Search reusable UdonSharp templates (Door, Pickup, Elevator, etc.)',
    SearchTemplateSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleSearchTemplate(container, SearchTemplateSchema.parse(input)) }],
    }),
  );

  server.tool(
    'optimize_sync',
    'Analyze synced variables and suggest compression/packing optimizations',
    OptimizeSyncSchema.shape,
    async (input) => ({
      content: [{ type: 'text' as const, text: handleOptimizeSync(container, OptimizeSyncSchema.parse(input)) }],
    }),
  );

  server.tool(
    'generate_network_architecture',
    'Generate networking diagram, ownership model, event flow, and persistence analysis',
    GenerateNetworkArchitectureSchema.shape,
    async (input) => ({
      content: [
        {
          type: 'text' as const,
          text: handleGenerateNetworkArchitecture(
            container,
            GenerateNetworkArchitectureSchema.parse(input),
          ),
        },
      ],
    }),
  );
}
