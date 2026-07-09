import type { NetworkArchitecture, TopicExplanation } from '../types/index.js';
import type { KnowledgeRepository } from '../repositories/index.js';
import { SyncRecommendationService } from './fix-sync-service.js';

/**
 * Generates network architecture diagrams and analysis.
 */
export class NetworkArchitectureService {
  private readonly syncService = new SyncRecommendationService();

  generate(description: string, code?: string, playerCount = 16): NetworkArchitecture {
    const ownership = this.analyzeOwnership(description, code);
    const eventFlow = this.analyzeEventFlow(code);
    const persistence = this.analyzePersistence(description, code);
    const recommendations = this.generateRecommendations(description, code, playerCount);
    const diagram = this.generateDiagram(description, ownership, eventFlow);

    return { diagram, ownership, eventFlow, persistence, recommendations };
  }

  private analyzeOwnership(description: string, code?: string): NetworkArchitecture['ownership'] {
    const items: NetworkArchitecture['ownership'] = [];

    if (code) {
      const setOwnerMatches = [...code.matchAll(/Networking\.SetOwner\s*\([^,]+,\s*(\w+)/g)];
      for (const match of setOwnerMatches) {
        items.push({
          object: 'GameObject (from SetOwner)',
          owner: match[1] ?? 'LocalPlayer',
          transferMode: 'OnInteraction',
          notes: 'Ownership transferred via SetOwner call',
        });
      }
    }

    if (description.toLowerCase().includes('pickup')) {
      items.push({
        object: 'Pickup Object',
        owner: 'Player who grabs',
        transferMode: 'OnPickup',
        notes: 'VRChat assigns ownership on pickup automatically',
      });
    }

    if (items.length === 0) {
      items.push({
        object: 'World Objects',
        owner: 'Instance Master',
        transferMode: 'Fixed',
        notes: 'Default ownership for non-interactive objects',
      });
    }

    return items;
  }

  private analyzeEventFlow(code?: string): NetworkArchitecture['eventFlow'] {
    const flows: NetworkArchitecture['eventFlow'] = [];

    if (code) {
      const networkEvents = [...code.matchAll(/SendCustomNetworkEvent\s*\([^,]+,\s*"(\w+)"/g)];
      for (const match of networkEvents) {
        flows.push({
          event: match[1] ?? 'Unknown',
          source: 'Local Owner',
          targets: ['All Players'],
          networked: true,
          reliability: 'Unreliable (default)',
        });
      }

      const localEvents = [...code.matchAll(/SendCustomEvent\s*\(\s*"(\w+)"/g)];
      for (const match of localEvents) {
        flows.push({
          event: match[1] ?? 'Unknown',
          source: 'Local',
          targets: ['Self'],
          networked: false,
          reliability: 'Local only',
        });
      }
    }

    if (flows.length === 0) {
      flows.push({
        event: 'OnPlayerJoined',
        source: 'VRChat SDK',
        targets: ['All Udon Behaviours'],
        networked: false,
        reliability: 'Guaranteed local',
      });
    }

    return flows;
  }

  private analyzePersistence(description: string, code?: string): NetworkArchitecture['persistence'] {
    const items: NetworkArchitecture['persistence'] = [];

    if (code?.includes('PlayerData')) {
      items.push({
        key: 'PlayerData keys',
        storage: 'VRChat Cloud (per-user)',
        scope: 'Cross-instance',
        notes: 'Persists between sessions for same user',
      });
    }

    if (description.toLowerCase().includes('persist') || code?.includes('PlayerData')) {
      items.push({
        key: 'World State',
        storage: 'UdonSynced + Manual Serialization',
        scope: 'Per-instance',
        notes: 'Resets when instance closes',
      });
    }

    return items;
  }

  private generateRecommendations(
    description: string,
    code?: string,
    playerCount = 16,
  ): string[] {
    const recs: string[] = [
      `Design for ${playerCount} concurrent players - test at max capacity`,
      'Use Manual sync mode by default; upgrade to Continuous only for physics objects',
      'Minimize SendCustomNetworkEvent calls - batch state changes when possible',
    ];

    if (code) {
      const syncRecs = this.syncService.recommend(code, description);
      for (const rec of syncRecs.filter((r) => r.priority === 'high')) {
        recs.push(`${rec.variable}: Use ${rec.recommendedMode} sync - ${rec.reasoning}`);
      }
    }

    if (description.toLowerCase().includes('game') || description.toLowerCase().includes('score')) {
      recs.push('Use instance master for authoritative game state');
      recs.push('Validate game actions server-side via ownership checks');
    }

    return recs;
  }

  private generateDiagram(
    description: string,
    ownership: NetworkArchitecture['ownership'],
    eventFlow: NetworkArchitecture['eventFlow'],
  ): string {
    const lines: string[] = [
      '```mermaid',
      'graph TB',
      '    subgraph Players',
      '        P1[Player 1 - Local]',
      '        P2[Player 2]',
      '        PN[Player N]',
      '    end',
      '    subgraph World',
      '        IM[Instance Master]',
    ];

    for (const own of ownership.slice(0, 3)) {
      lines.push(`        ${own.object.replace(/\s/g, '_')}[${own.object}]`);
    }

    lines.push('    end');

    for (const flow of eventFlow.slice(0, 5)) {
      if (flow.networked) {
        lines.push(`    P1 -->|${flow.event}| ${flow.targets[0]?.replace(/\s/g, '_') ?? 'World'}`);
      }
    }

    lines.push('```');
    lines.push('');
    lines.push(`**System:** ${description.slice(0, 100)}`);
    lines.push('');
    lines.push('**Ownership Model:**');
    for (const own of ownership) {
      lines.push(`- ${own.object}: ${own.owner} (${own.transferMode})`);
    }

    return lines.join('\n');
  }
}

/**
 * Explains Udon/VRChat topics using knowledge base.
 */
export class ExplanationService {
  constructor(private readonly knowledgeRepo: KnowledgeRepository) {}

  explain(
    topic: string,
    sdkVersion: string,
    depth: 'brief' | 'detailed' | 'expert' = 'detailed',
  ): TopicExplanation {
    const chunks = this.knowledgeRepo.findByTopic(topic);
    const primary = chunks[0];

    const explanation = primary
      ? primary.content.slice(0, depth === 'brief' ? 500 : depth === 'detailed' ? 2000 : 5000)
      : this.getBuiltinExplanation(topic);

    const examples = chunks
      .filter((c) => c.isExample)
      .slice(0, 3)
      .map((c) => c.content.slice(0, 500));

    const caveats = this.extractCaveats(chunks, topic);
    const relatedTopics = this.findRelated(topic, chunks);
    const sources = chunks.slice(0, 5).map((c) => c.filePath);

    return {
      topic,
      sdkVersion,
      explanation,
      examples,
      caveats,
      relatedTopics,
      sources,
    };
  }

  private getBuiltinExplanation(topic: string): string {
    const builtins: Record<string, string> = {
      sync: 'UdonSynced variables replicate state across players. Choose sync mode based on update frequency: None, Continuous, Manual, or OnChange.',
      networking: 'VRChat uses ownership-based networking. Only the object owner should write synced variables. Use SendCustomNetworkEvent for cross-player communication.',
      udonsharp: 'UdonSharp compiles a subset of C# to Udon bytecode. Not all C# features are supported - no LINQ, async, generics (limited), or reflection.',
    };
    const key = Object.keys(builtins).find((k) => topic.toLowerCase().includes(k));
    return key ? builtins[key]! : `No detailed documentation found for "${topic}". Try search_docs for more results.`;
  }

  private extractCaveats(chunks: Array<{ content: string }>, topic: string): string[] {
    const caveats: string[] = [];
    for (const chunk of chunks) {
      const warningMatches = chunk.content.match(/(?:⚠️|WARNING|CAVEAT|NOTE|IMPORTANT)[:\s]*(.+)/gi);
      if (warningMatches) {
        caveats.push(...warningMatches.map((m) => m.replace(/^(⚠️|WARNING|CAVEAT|NOTE|IMPORTANT)[:\s]*/i, '').trim()));
      }
    }
    if (caveats.length === 0) {
      caveats.push(`Always test ${topic} with multiple players in a private instance`);
      caveats.push('UdonSharp limitations may affect implementation - validate with validate_udon');
    }
    return caveats.slice(0, 5);
  }

  private findRelated(topic: string, chunks: Array<{ tags: string[]; category: string }>): string[] {
    const related = new Set<string>();
    for (const chunk of chunks) {
      chunk.tags.forEach((t) => related.add(t));
      related.add(chunk.category);
    }
    related.delete(topic.toLowerCase());
    return [...related].slice(0, 8);
  }
}
