import type { ValidationIssue, ValidationResult } from '../types/index.js';

/** Base interface for all validators */
export interface Validator {
  name: string;
  validate(code: string, sdkVersion?: string): ValidationIssue[];
}

/**
 * Detects unsupported C# APIs in UdonSharp.
 */
export class UnsupportedApiValidator implements Validator {
  name = 'unsupported-api';

  private readonly unsupportedPatterns: Array<{
    pattern: RegExp;
    message: string;
    suggestion: string;
  }> = [
    {
      pattern: /\bList\s*</,
      message: 'System.Collections.Generic.List<T> is not supported in UdonSharp',
      suggestion: 'Use VRC.SDK3.Data.DataList instead',
    },
    {
      pattern: /\bDictionary\s*</,
      message: 'Dictionary<TKey, TValue> is not supported in UdonSharp',
      suggestion: 'Use VRC.SDK3.Data.DataDictionary instead',
    },
    {
      pattern: /\basync\s+/,
      message: 'async/await is not supported in UdonSharp',
      suggestion: 'Use SendCustomEventDelayedSeconds or SendCustomNetworkEvent for delayed execution',
    },
    {
      pattern: /\bTask\s*</,
      message: 'Task<T> is not supported in UdonSharp',
      suggestion: 'Use custom events with SendCustomEventDelayedSeconds',
    },
    {
      pattern: /\bLINQ\b|\.Where\(|\.Select\(|\.FirstOrDefault\(/,
      message: 'LINQ is not supported in UdonSharp',
      suggestion: 'Use explicit for loops with arrays or DataList',
    },
    {
      pattern: /\bThread\b|\bTask\.Run\b/,
      message: 'Threading is not supported in UdonSharp',
      suggestion: 'All code runs on the main thread; use events for timing',
    },
    {
      pattern: /\bFile\.|System\.IO\./,
      message: 'File I/O is not supported in UdonSharp',
      suggestion: 'Use PlayerData or VRC JSON API for persistence',
    },
    {
      pattern: /\bReflection\b|typeof\([^)]+\)\.Get/,
      message: 'Reflection is not supported in UdonSharp',
      suggestion: 'Use explicit type references and UdonSynced variables',
    },
    {
      pattern: /\bCoroutine\b|StartCoroutine\(/,
      message: 'Unity Coroutines are not supported in UdonSharp',
      suggestion: 'Use SendCustomEventDelayedSeconds(this, "MethodName", delay)',
    },
    {
      pattern: /\bdelegate\b|\bAction\s*</,
      message: 'Delegates and Action<T> have limited/no support in UdonSharp',
      suggestion: 'Use SendCustomEvent with string event names',
    },
    {
      pattern: /\btry\s*\{/,
      message: 'try/catch is not supported in UdonSharp',
      suggestion: 'Validate inputs manually before operations',
    },
    {
      pattern: /\bNullable\s*</,
      message: 'Nullable<T> is not supported in UdonSharp',
      suggestion: 'Use sentinel values or separate bool flags',
    },
    {
      pattern: /\bStringBuilder\b/,
      message: 'StringBuilder is not supported in UdonSharp',
      suggestion: 'Use string concatenation (limited) or pre-allocated strings',
    },
    {
      pattern: /\bDateTime\b/,
      message: 'DateTime is not supported in UdonSharp',
      suggestion: 'Use Time.time or Networking.GetNetworkDateTime()',
    },
    {
      pattern: /\bRandom\b(?!\s*\()/,
      message: 'System.Random is not supported; use UnityEngine.Random',
      suggestion: 'Use UnityEngine.Random.Range() instead',
    },
  ];

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const lines = code.split('\n');

    for (const { pattern, message, suggestion } of this.unsupportedPatterns) {
      lines.forEach((line, index) => {
        if (pattern.test(line)) {
          issues.push({
            severity: 'error',
            message,
            line: index + 1,
            rule: this.name,
            suggestion,
            code: line.trim(),
          });
        }
      });
    }

    return issues;
  }
}

/**
 * Validates networking patterns and event usage.
 */
export class NetworkingValidator implements Validator {
  name = 'networking';

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const lines = code.split('\n');

    lines.forEach((line, index) => {
      if (/SendCustomEvent\s*\(/.test(line) && !/SendCustomNetworkEvent/.test(line)) {
        if (/OnPlayerJoined|OnPlayerLeft|synced|Sync/i.test(code)) {
          issues.push({
            severity: 'warning',
            message: 'SendCustomEvent is local-only; use SendCustomNetworkEvent for networked behaviour',
            line: index + 1,
            rule: this.name,
            suggestion: 'Networking.LocalPlayer or Networking.IsOwner check + SendCustomNetworkEvent',
            code: line.trim(),
          });
        }
      }

      if (/Networking\.SetOwner/.test(line) && !/IsOwner/.test(code)) {
        issues.push({
          severity: 'info',
          message: 'SetOwner called but no IsOwner checks found',
          line: index + 1,
          rule: this.name,
          suggestion: 'Guard synced variable writes with if (Networking.IsOwner(gameObject))',
        });
      }

      if (/\[UdonSynced\][\s\S]*?void\s+Update\s*\(/m.test(code)) {
        issues.push({
          severity: 'warning',
          message: 'Writing synced variables in Update() causes excessive bandwidth',
          line: index + 1,
          rule: this.name,
          suggestion: 'Use OnDeserialization or Manual sync with RequestSerialization()',
        });
      }

      if (/RequestSerialization\s*\(\)/.test(line)) {
        const context = code.slice(0, code.indexOf(line));
        if (!/\[UdonSynced\]/.test(context)) {
          issues.push({
            severity: 'warning',
            message: 'RequestSerialization() without nearby [UdonSynced] variable',
            line: index + 1,
            rule: this.name,
            suggestion: 'Only call RequestSerialization when modifying UdonSynced fields',
          });
        }
      }
    });

    return issues;
  }
}

/**
 * Detects performance anti-patterns.
 */
export class PerformanceValidator implements Validator {
  name = 'performance';

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const lines = code.split('\n');

    lines.forEach((line, index) => {
      if (/void\s+Update\s*\(\)/.test(line)) {
        const updateBody = this.extractMethodBody(code, 'Update');
        if (updateBody && (/GetComponent|FindObject|GameObject\.Find/.test(updateBody))) {
          issues.push({
            severity: 'warning',
            message: 'Expensive lookup in Update() - cache references in Start()',
            line: index + 1,
            rule: this.name,
            suggestion: 'Store component references as private fields initialized in Start()',
          });
        }
      }

      if (/Debug\.Log/.test(line) && !/\/\//.test(line.split('Debug')[0] ?? '')) {
        issues.push({
          severity: 'suggestion',
          message: 'Debug.Log in production code impacts performance',
          line: index + 1,
          rule: this.name,
          suggestion: 'Remove or wrap in #if UNITY_EDITOR / use conditional logging flag',
        });
      }

      if (/string\s+\+\s*=|"\s*\+/.test(line)) {
        issues.push({
          severity: 'warning',
          message: 'String concatenation in loops causes GC pressure in Udon',
          line: index + 1,
          rule: this.name,
          suggestion: 'Minimize string operations; use fixed format strings',
        });
      }
    });

    return issues;
  }

  private extractMethodBody(code: string, methodName: string): string | null {
    const match = code.match(new RegExp(`void\\s+${methodName}\\s*\\(\\)[^{]*\\{([\\s\\S]*?)\\n\\s*\\}`));
    return match?.[1] ?? null;
  }
}

/**
 * Validates sync mode usage on UdonSynced variables.
 */
export class SyncValidator implements Validator {
  name = 'sync';

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const syncedVars = [...code.matchAll(/\[UdonSynced\][^\n]*\n\s*(?:public\s+)?(\w+)\s+(\w+)/g)];

    for (const match of syncedVars) {
      const type = match[1] ?? 'unknown';
      const name = match[2] ?? 'unknown';
      const varContext = code.slice(Math.max(0, (match.index ?? 0) - 200), (match.index ?? 0) + 200);

      if (['string', 'Vector3', 'Quaternion'].includes(type)) {
        issues.push({
          severity: 'info',
          message: `Synced variable '${name}' (${type}) - consider bandwidth impact`,
          rule: this.name,
          suggestion: type === 'string' ? 'Use int IDs instead of strings when possible' : 'Use Manual or OnChange sync mode',
        });
      }

      if (/VRCPlayerApi/.test(type)) {
        issues.push({
          severity: 'error',
          message: `Cannot sync VRCPlayerApi directly ('${name}')`,
          rule: this.name,
          suggestion: 'Sync player ID as int: player.playerId',
        });
      }

      if (!/FieldChangeCallback/.test(varContext) && type === 'bool') {
        issues.push({
          severity: 'suggestion',
          message: `Bool synced var '${name}' could use FieldChangeCallback for reactions`,
          rule: this.name,
          suggestion: 'Add [FieldChangeCallback(nameof(OnVarChanged))] for efficient updates',
        });
      }
    }

    return issues;
  }
}

/**
 * Checks SDK version compatibility.
 */
export class SdkCompatibilityValidator implements Validator {
  name = 'sdk-compatibility';

  private readonly deprecatedApis: Array<{
    pattern: RegExp;
    message: string;
    since: string;
    replacement: string;
  }> = [
    {
      pattern: /VRCSDK2/,
      message: 'VRCSDK2 API is deprecated',
      since: '3.0.0',
      replacement: 'Migrate to VRC.SDK3',
    },
    {
      pattern: /VRC\.Udon\.Common\.Interfaces/,
      message: 'Old Udon interfaces path is deprecated',
      since: '3.1.0',
      replacement: 'Use VRC.Udon and VRC.SDK3 namespaces',
    },
    {
      pattern: /Networking\.GetOwner/,
      message: 'Networking.GetOwner is deprecated',
      since: '3.4.0',
      replacement: 'Use Networking.GetOwner(gameObject) or VRCPlayerApi.GetPlayerById',
    },
  ];

  validate(code: string, sdkVersion = '3.7.0'): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    for (const api of this.deprecatedApis) {
      if (api.pattern.test(code)) {
        issues.push({
          severity: 'warning',
          message: `${api.message} (since SDK ${api.since})`,
          rule: this.name,
          suggestion: api.replacement,
        });
      }
    }

    if (sdkVersion.startsWith('3.5') && /PlayerData\.GetString/.test(code)) {
      issues.push({
        severity: 'info',
        message: 'PlayerData API expanded in SDK 3.6+',
        rule: this.name,
        suggestion: 'Consider PlayerData.GetBytes for binary data in SDK 3.6+',
      });
    }

    return issues;
  }
}

/**
 * Validates UdonSharp naming conventions.
 */
export class NamingValidator implements Validator {
  name = 'naming';

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    const classMatch = code.match(/class\s+(\w+)\s*:\s*UdonSharpBehaviour/);
    if (classMatch?.[1] && !/^[A-Z][a-zA-Z0-9]*$/.test(classMatch[1])) {
      issues.push({
        severity: 'warning',
        message: `Class name '${classMatch[1]}' should be PascalCase`,
        rule: this.name,
        suggestion: 'Rename to PascalCase matching the .cs filename',
      });
    }

    const syncedMatches = [...code.matchAll(/\[UdonSynced\][^\n]*\n\s*(?:public\s+)?\w+\s+(\w+)/g)];
    for (const match of syncedMatches) {
      const name = match[1];
      if (name && name.startsWith('_')) {
        issues.push({
          severity: 'warning',
          message: `Synced variable '${name}' should not start with underscore`,
          rule: this.name,
          suggestion: 'Use camelCase without leading underscore for synced fields',
        });
      }
    }

    return issues;
  }
}

/**
 * General code quality checks.
 */
export class CodeQualityValidator implements Validator {
  name = 'code-quality';

  validate(code: string): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    if (!/using\s+UdonSharp/.test(code)) {
      issues.push({
        severity: 'error',
        message: 'Missing UdonSharp using directive',
        rule: this.name,
        suggestion: 'Add: using UdonSharp;',
      });
    }

    if (!/UdonSharpBehaviour/.test(code)) {
      issues.push({
        severity: 'error',
        message: 'Class must inherit from UdonSharpBehaviour',
        rule: this.name,
        suggestion: 'Change base class to UdonSharpBehaviour',
      });
    }

    if (!/\[UdonBehaviourSyncMode/.test(code) && /\[UdonSynced\]/.test(code)) {
      issues.push({
        severity: 'warning',
        message: 'Synced variables without UdonBehaviourSyncMode attribute',
        rule: this.name,
        suggestion: 'Add [UdonBehaviourSyncMode(BehaviourSyncMode.Manual)] or appropriate mode',
      });
    }

    const publicFields = [...code.matchAll(/public\s+(?!class|void|override)\w+\s+(\w+)\s*[=;]/g)];
    for (const match of publicFields) {
      if (!/\[UdonSynced\]/.test(code.slice(Math.max(0, (match.index ?? 0) - 50), match.index))) {
        issues.push({
          severity: 'suggestion',
          message: `Public field '${match[1]}' exposed in Inspector - consider [SerializeField] private`,
          rule: this.name,
          suggestion: 'Use [SerializeField] private for non-synced inspector fields',
        });
      }
    }

    return issues;
  }
}

/**
 * Orchestrates all validators.
 */
export class ValidationService {
  private readonly validators: Validator[];

  constructor() {
    this.validators = [
      new UnsupportedApiValidator(),
      new NetworkingValidator(),
      new PerformanceValidator(),
      new SyncValidator(),
      new SdkCompatibilityValidator(),
      new NamingValidator(),
      new CodeQualityValidator(),
    ];
  }

  validate(code: string, sdkVersion?: string): ValidationResult {
    const issues: ValidationIssue[] = [];

    for (const validator of this.validators) {
      issues.push(...validator.validate(code, sdkVersion));
    }

    const errors = issues.filter((i) => i.severity === 'error').length;
    const warnings = issues.filter((i) => i.severity === 'warning').length;
    const suggestions = issues.filter(
      (i) => i.severity === 'suggestion' || i.severity === 'info',
    ).length;

    return {
      valid: errors === 0,
      issues,
      summary: { errors, warnings, suggestions },
    };
  }
}
