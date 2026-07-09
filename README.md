# VRChat Udon MCP

Servidor [Model Context Protocol (MCP)](https://modelcontextprotocol.io) para desarrollo de mundos VRChat con **UdonSharp**. Proporciona documentación, validación de código, generación de scripts, análisis de networking y plantillas reutilizables directamente en tu IDE con IA.

## Características

- **12 herramientas MCP** completamente funcionales
- **8 recursos MCP** (documentación, plantillas, guías, matriz SDK)
- Base de conocimiento con búsqueda keyword + fuzzy (MiniSearch)
- Motor de validación C# para UdonSharp (6 validadores)
- Plantillas UdonSharp listas para usar (puerta, pickup, elevador, etc.)
- Arquitectura limpia: Repository Pattern, DI, servicios modulares
- TypeScript estricto, ESLint, Prettier, Vitest

## Requisitos

- **Node.js** 22 o superior
- **pnpm** 9+
- Unity con VRChat SDK 3 + UdonSharp (para usar los scripts generados)

## Instalación

```bash
git clone https://github.com/MauDevVR/vrchat-udon-mcp.git
cd vrchat-udon-mcp
pnpm install
pnpm build
pnpm build-index
```

## Uso

### Iniciar el servidor

```bash
pnpm start
```

### Modo desarrollo

```bash
pnpm dev
```

### Scripts disponibles

| Script | Descripción |
|--------|-------------|
| `pnpm build` | Compila TypeScript a `dist/` |
| `pnpm start` | Inicia el servidor MCP |
| `pnpm dev` | Modo watch para desarrollo |
| `pnpm test` | Ejecuta tests unitarios |
| `pnpm lint` | Verifica código con ESLint |
| `pnpm format` | Formatea con Prettier |
| `pnpm update-docs` | Descarga documentación externa |
| `pnpm build-index` | Reconstruye índices de búsqueda |

## Configuración en Cursor

Añade esto a tu configuración MCP de Cursor (`.cursor/mcp.json` o Settings → MCP):

```json
{
  "mcpServers": {
    "vrchat-udon": {
      "command": "node",
      "args": ["C:/ruta/completa/a/vrchat-udon-mcp/dist/index.js"]
    }
  }
}
```

> Reemplaza la ruta con la ubicación real del proyecto después de `pnpm build`.

## Configuración en Claude Desktop

Edita `%APPDATA%\Claude\claude_desktop_config.json` (Windows) o `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "vrchat-udon": {
      "command": "node",
      "args": ["C:/ruta/completa/a/vrchat-udon-mcp/dist/index.js"]
    }
  }
}
```

## Configuración en VS Code

Con la extensión MCP compatible, añade al `settings.json`:

```json
{
  "mcp.servers": {
    "vrchat-udon": {
      "command": "node",
      "args": ["./dist/index.js"],
      "cwd": "C:/ruta/completa/a/vrchat-udon-mcp"
    }
  }
}
```

## Configuración del proyecto

Edita `config.json` en la raíz:

```json
{
  "sdkVersion": "3.7.0",
  "language": "es",
  "knowledgePaths": ["./src/knowledge", "./docs"],
  "templatePaths": ["./src/templates"],
  "indexPath": "./data/indexes",
  "search": {
    "fuzzy": 0.2,
    "headingWeight": 2.0,
    "exampleWeight": 1.5,
    "maxResults": 20
  }
}
```

| Campo | Descripción |
|-------|-------------|
| `sdkVersion` | Versión SDK VRChat objetivo |
| `language` | Idioma de respuestas (`es` / `en`) |
| `knowledgePaths` | Rutas a documentación markdown |
| `templatePaths` | Rutas a plantillas `.cs` |
| `indexPath` | Directorio de índices cacheados |
| `search.fuzzy` | Tolerancia fuzzy (0-1) |
| `search.headingWeight` | Peso de coincidencias en títulos |
| `search.exampleWeight` | Peso de ejemplos de código |

## Herramientas MCP

| Herramienta | Descripción |
|-------------|-------------|
| `search_docs` | Búsqueda keyword/fuzzy en documentación |
| `explain_topic` | Explicación detallada con ejemplos y advertencias |
| `search_examples` | Buscar ejemplos y patrones de código |
| `validate_udon` | Validar código C# (APIs, networking, rendimiento) |
| `fix_udon` | Corregir automáticamente código inválido |
| `recommend_sync` | Recomendar modos de sincronización |
| `generate_script` | Generar scripts UdonSharp por tipo |
| `analyze_project` | Analizar proyecto Unity/VRChat |
| `sdk_features` | APIs, cambios breaking, migraciones por versión |
| `search_template` | Buscar plantillas reutilizables |
| `optimize_sync` | Optimizar variables sincronizadas |
| `generate_network_architecture` | Diagrama de networking y flujo de eventos |

## Recursos MCP

| URI | Contenido |
|-----|-----------|
| `udon://docs/overview` | Documentación general |
| `udon://templates/index` | Índice de plantillas |
| `udon://rules/constraints` | Restricciones UdonSharp |
| `udon://sdk/matrix` | Matriz de versiones SDK |
| `udon://guides/networking` | Guía de networking |
| `udon://guides/constraints` | Guía de restricciones |
| `udon://guides/best-practices` | Mejores prácticas |
| `udon://guides/anti-patterns` | Anti-patrones |
| `udon://prompts/index` | Prompts reutilizables |

## Ejemplos de uso

### Validar código UdonSharp

Pide a tu asistente IA:

> "Usa validate_udon para revisar este script de puerta"

### Generar un script

> "Genera un script de elevador con generate_script tipo elevator"

### Analizar networking

> "Usa generate_network_architecture para describir mi sistema de inventario multiplayer"

### Buscar documentación

> "Busca en search_docs información sobre FieldChangeCallback"

## Solución de problemas

### El servidor no inicia

1. Verifica Node.js 22+: `node --version`
2. Recompila: `pnpm build`
3. Revisa que `dist/index.js` exista

### Búsqueda sin resultados

```bash
pnpm build-index
```

### Error de permisos en Windows

Usa rutas absolutas en la configuración MCP y evita espacios en la ruta si es posible.

### El asistente no ve las herramientas

- Reinicia Cursor/Claude después de cambiar la config MCP
- Verifica que el servidor arranque sin errores: `pnpm start` (debe quedarse esperando en stdio)

## Estructura del proyecto

```
vrchat-udon-mcp/
├── src/
│   ├── server.ts          # Servidor MCP
│   ├── index.ts           # Punto de entrada
│   ├── config/            # Carga de configuración
│   ├── tools/             # Handlers de herramientas MCP
│   ├── services/          # Lógica de negocio
│   ├── repositories/      # Acceso a datos
│   ├── parsers/           # Parser markdown
│   ├── validators/        # Validadores UdonSharp
│   ├── prompts/           # Prompts reutilizables
│   ├── knowledge/         # Base de conocimiento seed
│   ├── templates/         # Plantillas UdonSharp
│   ├── sdk/               # Datos de features SDK
│   ├── utils/             # Utilidades
│   ├── types/             # Tipos TypeScript
│   ├── schemas/           # Esquemas Zod
│   └── tests/             # Tests unitarios
├── docs/                  # Documentación descargada
├── scripts/               # Scripts de mantenimiento
├── config.json            # Configuración
└── package.json
```

## Roadmap

- [ ] Búsqueda vectorial (embeddings) para consultas semánticas
- [ ] Integración directa con Unity Editor
- [ ] Validación contra versión exacta del compilador UdonSharp
- [ ] Más plantillas (vehículos, quests, puzzles avanzados)
- [ ] Soporte multilingüe completo (EN/ES/JP)
- [ ] CLI independiente para validación en CI/CD

## Contribuir

1. Fork del repositorio
2. Crea una rama: `git checkout -b feature/mi-mejora`
3. Commit: `git commit -m "feat: descripción"`
4. Push: `git push origin feature/mi-mejora`
5. Abre un Pull Request

Asegúrate de que pasen `pnpm lint`, `pnpm test` y `pnpm build`.

## Licencia

MIT © MauDevVR
