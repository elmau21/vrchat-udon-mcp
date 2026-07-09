import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ProjectAnalysis, PackageInfo, UdonBehaviourInfo, ProjectRecommendation, SyncedVariableInfo } from '../types/index.js';

/**
 * Analyzes Unity VRChat projects for SDK versions and improvements.
 */
export class ProjectAnalyzerService {
  analyze(projectPath: string): ProjectAnalysis {
    const packages = this.detectPackages(projectPath);
    const unityVersion = this.detectUnityVersion(projectPath);
    const vrcSdkVersion = this.detectVrcSdkVersion(projectPath, packages);
    const udonSharpVersion = this.detectUdonSharpVersion(projectPath);
    const udonBehaviours = this.findUdonBehaviours(projectPath);
    const recommendations = this.generateRecommendations(
      packages,
      udonBehaviours,
      vrcSdkVersion,
      udonSharpVersion,
    );

    return {
      projectPath,
      ...(unityVersion !== undefined ? { unityVersion } : {}),
      ...(vrcSdkVersion !== undefined ? { vrcSdkVersion } : {}),
      ...(udonSharpVersion !== undefined ? { udonSharpVersion } : {}),
      packages,
      udonBehaviours,
      recommendations,
    };
  }

  private detectUnityVersion(projectPath: string): string | undefined {
    const projectVersionPath = join(projectPath, 'ProjectSettings', 'ProjectVersion.txt');
    if (!existsSync(projectVersionPath)) return undefined;
    const content = readFileSync(projectVersionPath, 'utf-8');
    const match = content.match(/m_EditorVersion:\s*(.+)/);
    return match?.[1]?.trim();
  }

  private detectPackages(projectPath: string): PackageInfo[] {
    const packages: PackageInfo[] = [];
    const manifestPath = join(projectPath, 'Packages', 'manifest.json');
    if (!existsSync(manifestPath)) return packages;

    try {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
        dependencies?: Record<string, string>;
      };
      if (manifest.dependencies) {
        for (const [name, version] of Object.entries(manifest.dependencies)) {
          packages.push({ name, version });
        }
      }
    } catch {
      // Invalid manifest
    }
    return packages;
  }

  private detectVrcSdkVersion(projectPath: string, packages: PackageInfo[]): string | undefined {
    const vrcPackage = packages.find((p) => p.name.includes('vrc') || p.name.includes('vrchat'));
    if (vrcPackage) return vrcPackage.version;

    const vrcPath = join(projectPath, 'Packages', 'com.vrchat.worlds');
    if (existsSync(vrcPath)) {
      const packageJson = join(vrcPath, 'package.json');
      if (existsSync(packageJson)) {
        const pkg = JSON.parse(readFileSync(packageJson, 'utf-8')) as { version?: string };
        return pkg.version;
      }
    }
    return undefined;
  }

  private detectUdonSharpVersion(projectPath: string): string | undefined {
    const udonPath = join(projectPath, 'Packages', 'com.vrchat.worlds', 'Integrations', 'UdonSharp');
    const packageJson = join(udonPath, 'package.json');
    if (existsSync(packageJson)) {
      const pkg = JSON.parse(readFileSync(packageJson, 'utf-8')) as { version?: string };
      return pkg.version;
    }
    return undefined;
  }

  private findUdonBehaviours(projectPath: string): UdonBehaviourInfo[] {
    const behaviours: UdonBehaviourInfo[] = [];
    const assetsPath = join(projectPath, 'Assets');
    if (!existsSync(assetsPath)) return behaviours;

    this.scanForCsFiles(assetsPath, behaviours);
    return behaviours;
  }

  private scanForCsFiles(dir: string, behaviours: UdonBehaviourInfo[]): void {
    try {
      const entries = readdirSync(dir);
      for (const entry of entries) {
        const fullPath = join(dir, entry);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
          this.scanForCsFiles(fullPath, behaviours);
        } else if (entry.endsWith('.cs')) {
          const content = readFileSync(fullPath, 'utf-8');
          if (content.includes('UdonSharpBehaviour')) {
            behaviours.push({
              name: entry.replace('.cs', ''),
              path: fullPath,
              syncedVariables: this.extractSyncedVars(content),
            });
          }
        }
      }
    } catch {
      // Skip inaccessible directories
    }
  }

  private extractSyncedVars(content: string): SyncedVariableInfo[] {
    const vars: SyncedVariableInfo[] = [];
    const matches = [...content.matchAll(/\[UdonSynced\][^\n]*\n\s*(?:public\s+)?(\w+)\s+(\w+)/g)];
    for (const m of matches) {
      if (m[1] && m[2]) vars.push({ name: m[2], type: m[1] });
    }
    return vars;
  }

  private generateRecommendations(
    packages: PackageInfo[],
    behaviours: UdonBehaviourInfo[],
    vrcSdk?: string,
    udonSharp?: string,
  ): ProjectRecommendation[] {
    const recs: ProjectRecommendation[] = [];

    if (!vrcSdk) {
      recs.push({
        category: 'sdk',
        priority: 'high',
        message: 'VRC SDK not detected in project packages',
        action: 'Install VRChat Worlds SDK via VCC (VRChat Creator Companion)',
      });
    }

    if (!udonSharp) {
      recs.push({
        category: 'udonsharp',
        priority: 'high',
        message: 'UdonSharp integration not found',
        action: 'Add UdonSharp package through VCC or VRChat package manager',
      });
    }

    const totalSynced = behaviours.reduce((sum, b) => sum + b.syncedVariables.length, 0);
    if (totalSynced > 50) {
      recs.push({
        category: 'networking',
        priority: 'medium',
        message: `High synced variable count (${totalSynced}) across ${behaviours.length} behaviours`,
        action: 'Review sync modes and consider variable packing',
      });
    }

    for (const behaviour of behaviours) {
      if (behaviour.syncedVariables.length > 10) {
        recs.push({
          category: 'networking',
          priority: 'medium',
          message: `Behaviour '${behaviour.name}' has ${behaviour.syncedVariables.length} synced variables`,
          action: 'Split into multiple behaviours or reduce sync scope',
        });
      }
    }

    if (packages.some((p) => p.name.includes('sdk2'))) {
      recs.push({
        category: 'migration',
        priority: 'high',
        message: 'SDK2 package detected - migration required',
        action: 'Migrate to VRChat SDK3 for UdonSharp support',
      });
    }

    return recs;
  }
}
