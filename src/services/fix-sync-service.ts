import type { FixResult, FixChange, SyncRecommendation, SyncOptimization, SyncMode } from '../types/index.js';
import { ValidationService } from '../validators/index.js';

/**
 * Auto-fixes common UdonSharp code issues.
 */
export class FixService {
  private readonly validationService = new ValidationService();

  fix(code: string, sdkVersion?: string, issueHints?: string[]): FixResult {
    let fixed = code;
    const changes: FixChange[] = [];

    const replacements: Array<{
      pattern: RegExp;
      replacement: string;
      description: string;
    }> = [
      {
        pattern: /List<(\w+)>/g,
        replacement: 'DataList',
        description: 'Replace List<T> with DataList',
      },
      {
        pattern: /Dictionary<(\w+),\s*(\w+)>/g,
        replacement: 'DataDictionary',
        description: 'Replace Dictionary<K,V> with DataDictionary',
      },
      {
        pattern: /StartCoroutine\s*\(\s*(\w+)\s*\(\s*\)\s*\)/g,
        replacement: 'SendCustomEventDelayedSeconds(this, "$1", 0.1f)',
        description: 'Replace StartCoroutine with SendCustomEventDelayedSeconds',
      },
      {
        pattern: /\bIEnumerator\s+(\w+)\s*\(\s*\)/g,
        replacement: 'void $1',
        description: 'Convert IEnumerator coroutine to void method for custom events',
      },
      {
        pattern: /yield\s+return\s+new\s+WaitForSeconds\s*\(([^)]+)\)\s*;/g,
        replacement: 'SendCustomEventDelayedSeconds(this, "$METHOD$", $1);',
        description: 'Replace yield WaitForSeconds with delayed custom event',
      },
      {
        pattern: /async\s+void/g,
        replacement: 'void',
        description: 'Remove async modifier from void methods',
      },
      {
        pattern: /await\s+[^;]+;/g,
        replacement: '// TODO: Replace await with SendCustomEventDelayedSeconds',
        description: 'Comment out unsupported await expressions',
      },
      {
        pattern: /System\.Random/g,
        replacement: 'UnityEngine.Random',
        description: 'Replace System.Random with UnityEngine.Random',
      },
      {
        pattern: /Networking\.GetOwner\s*\(\s*\)/g,
        replacement: 'Networking.GetOwner(gameObject)',
        description: 'Update deprecated GetOwner() call',
      },
      {
        pattern: /SendCustomEvent\s*\(\s*"(\w+)"\s*\)/g,
        replacement: 'SendCustomNetworkEvent(VRC.Udon.Common.Interfaces.NetworkEventTarget.All, "$1")',
        description: 'Upgrade local SendCustomEvent to networked event',
      },
    ];

    for (const { pattern, replacement, description } of replacements) {
      const before = fixed;
      fixed = fixed.replace(pattern, replacement);
      if (before !== fixed) {
        changes.push({
          description,
          before: before.slice(0, 100),
          after: fixed.slice(0, 100),
        });
      }
    }

    if (!/\[UdonBehaviourSyncMode/.test(fixed) && /\[UdonSynced\]/.test(fixed)) {
      fixed = fixed.replace(
        /(public\s+class\s+\w+\s*:\s*UdonSharpBehaviour\s*\{)/,
        '$1\n    [UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]',
      );
      changes.push({
        description: 'Add UdonBehaviourSyncMode.Manual for synced behaviour',
        before: 'missing sync mode',
        after: '[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]',
      });
    }

    if (issueHints?.length) {
      for (const hint of issueHints) {
        if (hint.toLowerCase().includes('owner') && !/Networking\.IsOwner/.test(fixed)) {
          fixed = fixed.replace(
            /(\[UdonSynced\][^\n]+\n\s*(?:public\s+)?\w+\s+\w+;)/,
            'if (!Networking.IsOwner(gameObject)) return;\n        $1',
          );
          changes.push({
            description: 'Add IsOwner guard for synced variable writes',
            before: 'unprotected sync write',
            after: 'if (!Networking.IsOwner(gameObject)) return;',
          });
        }
      }
    }

    const validation = this.validationService.validate(fixed, sdkVersion);
    void validation;

    return { original: code, fixed, changes };
  }
}

/**
 * Recommends sync modes for UdonSynced variables.
 */
export class SyncRecommendationService {
  recommend(code: string, context?: string): SyncRecommendation[] {
    const recommendations: SyncRecommendation[] = [];
    const syncedVars = [...code.matchAll(/\[UdonSynced\][^\n]*\n\s*(?:public\s+)?(\w+)\s+(\w+)/g)];

    for (const match of syncedVars) {
      const type = match[1] ?? 'unknown';
      const name = match[2] ?? 'unknown';
      const rec = this.recommendForVariable(name, type, code, context);
      recommendations.push(rec);
    }

    return recommendations;
  }

  private recommendForVariable(
    name: string,
    type: string,
    code: string,
    context?: string,
  ): SyncRecommendation {
    const isPosition = /position|transform|velocity|move/i.test(name);
    const isState = /state|phase|step|mode|status/i.test(name);
    const isCounter = /count|score|points|health|ammo/i.test(name);
    const isBool = type === 'bool';
    const updatesInUpdate = /void\s+Update/.test(code) && new RegExp(name).test(code);

    let recommendedMode: SyncMode = 'Manual';
    let reasoning = '';
    let bandwidthEstimate = 'Low (~1-4 bytes/event)';
    let priority: 'high' | 'medium' | 'low' = 'medium';

    if (isPosition || updatesInUpdate) {
      recommendedMode = 'Continuous';
      reasoning = `Variable '${name}' appears position/movement related or updates frequently`;
      bandwidthEstimate = 'High (~12-20 bytes/frame per player)';
      priority = 'high';
    } else if (isBool || isState) {
      recommendedMode = 'OnChange';
      reasoning = `Bool/state variable '${name}' only needs sync when value changes`;
      bandwidthEstimate = 'Very Low (~1 byte on change)';
      priority = 'low';
    } else if (isCounter) {
      recommendedMode = 'Manual';
      reasoning = `Counter '${name}' should sync on explicit game events, not every frame`;
      bandwidthEstimate = 'Low (~4 bytes/event)';
      priority = 'medium';
    } else if (type === 'string') {
      recommendedMode = 'Manual';
      reasoning = `String '${name}' is bandwidth-heavy; sync only when necessary`;
      bandwidthEstimate = 'Medium-High (length + 2 bytes)';
      priority = 'high';
    } else {
      recommendedMode = 'Manual';
      reasoning = `Default Manual sync for '${name}' - call RequestSerialization() on change`;
      priority = 'medium';
    }

    if (context?.toLowerCase().includes('puzzle') || context?.toLowerCase().includes('quest')) {
      recommendedMode = 'Manual';
      reasoning += '. Puzzle/quest systems benefit from Manual sync for deterministic state';
    }

    return {
      variable: name,
      recommendedMode,
      reasoning,
      bandwidthEstimate,
      priority,
    };
  }
}

/**
 * Analyzes and optimizes synced variable usage.
 */
export class SyncOptimizationService {
  optimize(code: string, playerCount = 16): SyncOptimization[] {
    const optimizations: SyncOptimization[] = [];
    const syncedVars = [...code.matchAll(/\[UdonSynced\][^\n]*\n\s*(?:public\s+)?(\w+)\s+(\w+)/g)];

    for (const match of syncedVars) {
      const type = match[1] ?? 'unknown';
      const name = match[2] ?? 'unknown';
      optimizations.push(this.optimizeVariable(name, type, playerCount));
    }

    return optimizations;
  }

  private optimizeVariable(name: string, type: string, playerCount: number): SyncOptimization {
    const optimizations: Record<string, Partial<SyncOptimization>> = {
      string: {
        suggestedType: 'int (ID lookup table)',
        estimatedSavings: `~${playerCount * 20} bytes/sec at 1Hz`,
        reasoning: 'Replace string sync with int ID referencing a local string table',
      },
      float: {
        packingSuggestion: 'Use byte (0-255) or short if precision allows',
        estimatedSavings: `~${playerCount * 3} bytes/update`,
        reasoning: 'Float uses 4 bytes; byte/short may suffice for percentages and scores',
      },
      Vector3: {
        packingSuggestion: 'Sync only needed axes or use quantized shorts',
        estimatedSavings: `~${playerCount * 8} bytes/update`,
        reasoning: 'Vector3 is 12 bytes; consider syncing 2D position as Vector2 (8 bytes)',
      },
      int: {
        packingSuggestion: 'Use byte or short if value range is limited',
        estimatedSavings: `~${playerCount * 2} bytes/update`,
        reasoning: 'Int uses 4 bytes; byte (0-255) or short (-32768 to 32767) may work',
      },
      bool: {
        packingSuggestion: 'Pack multiple bools into a single byte flags field',
        estimatedSavings: `~${playerCount * 0.75} bytes per extra bool`,
        reasoning: 'Up to 8 bools can share one byte using bit flags',
      },
    };

    const opt = optimizations[type] ?? {
      reasoning: `Review if '${name}' (${type}) needs to be synced to all players`,
      estimatedSavings: 'Variable',
    };

    return {
      variable: name,
      currentType: type,
      ...(opt.suggestedType !== undefined ? { suggestedType: opt.suggestedType } : {}),
      ...(opt.packingSuggestion !== undefined ? { packingSuggestion: opt.packingSuggestion } : {}),
      estimatedSavings: opt.estimatedSavings ?? 'Unknown',
      reasoning: opt.reasoning ?? 'Review sync necessity',
    };
  }
}
