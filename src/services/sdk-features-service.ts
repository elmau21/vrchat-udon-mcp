import type { SdkFeature } from '../types/index.js';
import { SDK_FEATURES } from '../sdk/features.js';

/**
 * Provides SDK feature information, breaking changes, and migration notes.
 */
export class SdkFeaturesService {
  getFeatures(options?: {
    sdkVersion?: string;
    category?: string;
    includeDeprecated?: boolean;
  }): SdkFeature[] {
    let features = [...SDK_FEATURES];

    if (options?.sdkVersion) {
      features = features.filter((f) => f.sdkVersion <= options.sdkVersion!);
    }
    if (options?.category) {
      features = features.filter(
        (f) => f.category.toLowerCase() === options.category!.toLowerCase(),
      );
    }
    if (options?.includeDeprecated === false) {
      features = features.filter((f) => f.status !== 'deprecated' && f.status !== 'removed');
    }

    return features;
  }

  getBreakingChanges(sdkVersion: string): SdkFeature[] {
    return SDK_FEATURES.filter(
      (f) => f.status === 'deprecated' || f.status === 'removed' || f.sdkVersion === sdkVersion,
    );
  }

  getMigrationNotes(fromVersion: string, toVersion: string): string[] {
    const notes: string[] = [];
    const relevant = SDK_FEATURES.filter(
      (f) => f.sdkVersion > fromVersion && f.sdkVersion <= toVersion && f.migrationNotes,
    );
    for (const feature of relevant) {
      if (feature.migrationNotes) notes.push(`[${feature.sdkVersion}] ${feature.name}: ${feature.migrationNotes}`);
    }
    return notes;
  }
}
