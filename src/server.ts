import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { ServiceContainer } from './services/container.js';
import { registerTools } from './tools/register.js';
import { SDK_VERSION_MATRIX } from './sdk/features.js';
import { PROMPTS } from './prompts/index.js';

const RESOURCE_DEFINITIONS = [
  {
    uri: 'udon://docs/overview',
    name: 'Documentación Udon',
    description: 'Documentación general de UdonSharp y VRChat',
    mimeType: 'text/markdown',
    content: () => '# Documentación Udon\n\nUsa search_docs para buscar temas específicos.',
  },
  {
    uri: 'udon://templates/index',
    name: 'Plantillas UdonSharp',
    description: 'Índice de plantillas reutilizables',
    mimeType: 'application/json',
    content: (container: ServiceContainer) =>
      JSON.stringify(container.templateRepo.getAll().map((t) => ({ id: t.id, name: t.name, category: t.category })), null, 2),
  },
  {
    uri: 'udon://rules/constraints',
    name: 'Reglas y Restricciones',
    description: 'Restricciones de UdonSharp y APIs no soportadas',
    mimeType: 'text/markdown',
    content: (container: ServiceContainer) => {
      const chunks = container.knowledgeRepo.getByCategory('constraints');
      return chunks.map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n') || '# Restricciones UdonSharp\n\nConsulta validate_udon para validar código.';
    },
  },
  {
    uri: 'udon://sdk/matrix',
    name: 'Matriz de Versiones SDK',
    description: 'Versiones SDK, Unity y cambios importantes',
    mimeType: 'application/json',
    content: () => JSON.stringify(SDK_VERSION_MATRIX, null, 2),
  },
  {
    uri: 'udon://guides/networking',
    name: 'Guía de Networking',
    description: 'Guía de networking, ownership y sincronización',
    mimeType: 'text/markdown',
    content: (container: ServiceContainer) => {
      const chunks = container.knowledgeRepo.getByCategory('networking');
      return chunks.map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n') || '# Networking VRChat';
    },
  },
  {
    uri: 'udon://guides/constraints',
    name: 'Guía de Restricciones',
    description: 'APIs no soportadas y alternativas',
    mimeType: 'text/markdown',
    content: (container: ServiceContainer) => {
      const chunks = container.knowledgeRepo.getByCategory('constraints');
      return chunks.map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n');
    },
  },
  {
    uri: 'udon://guides/best-practices',
    name: 'Mejores Prácticas',
    description: 'Patrones recomendados para desarrollo UdonSharp',
    mimeType: 'text/markdown',
    content: (container: ServiceContainer) => {
      const chunks = container.knowledgeRepo.getByCategory('patterns');
      return chunks.map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n') || '# Mejores Prácticas';
    },
  },
  {
    uri: 'udon://guides/anti-patterns',
    name: 'Anti-patrones',
    description: 'Patrones a evitar en UdonSharp',
    mimeType: 'text/markdown',
    content: (container: ServiceContainer) => {
      const chunks = container.knowledgeRepo.getByCategory('anti-patterns');
      return chunks.map((c) => `## ${c.title}\n\n${c.content}`).join('\n\n---\n\n') || '# Anti-patrones';
    },
  },
  {
    uri: 'udon://prompts/index',
    name: 'Prompts Reutilizables',
    description: 'Prompts para generación de scripts y revisiones',
    mimeType: 'application/json',
    content: () => JSON.stringify(PROMPTS.map((p) => ({ id: p.id, name: p.name, description: p.description })), null, 2),
  },
];

/**
 * Creates and configures the VRChat Udon MCP server.
 */
export function createServer(container: ServiceContainer): McpServer {
  const server = new McpServer({
    name: 'vrchat-udon-mcp',
    version: '1.0.0',
  });

  registerTools(server, container);
  registerResources(server, container);

  return server;
}

function registerResources(server: McpServer, container: ServiceContainer): void {
  for (const resource of RESOURCE_DEFINITIONS) {
    server.resource(
      resource.name,
      resource.uri,
      { description: resource.description, mimeType: resource.mimeType },
      async () => ({
        contents: [
          {
            uri: resource.uri,
            mimeType: resource.mimeType,
            text: resource.content(container),
          },
        ],
      }),
    );
  }
}

/**
 * Starts the MCP server on stdio transport.
 */
export async function startServer(container: ServiceContainer): Promise<void> {
  const server = createServer(container);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
