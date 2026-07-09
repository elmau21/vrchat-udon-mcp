import type { ScriptType } from '../types/index.js';
import { TemplateRepository } from '../repositories/index.js';

/**
 * Generates complete UdonSharp scripts by type.
 */
export class ScriptGeneratorService {
  constructor(private readonly templateRepo: TemplateRepository) {}

  generate(
    type: ScriptType,
    name?: string,
    requirements?: string,
    _sdkVersion?: string,
  ): string {
    const className = name ?? this.defaultClassName(type);
    const template =
      this.templateRepo.getById(type) ??
      this.templateRepo.getById(type.replace(/_/g, '')) ??
      this.templateRepo.search(type)[0] ??
      this.templateRepo.search(type.replace(/_/g, ' '))[0];

    if (template) {
      let code = template.code.replace(/class\s+\w+\s*:/, `class ${className} :`);
      if (requirements) {
        code = `${code}\n\n/* Additional requirements:\n${requirements}\n*/`;
      }
      return code;
    }

    return this.generateFallback(type, className, requirements);
  }

  private defaultClassName(type: ScriptType): string {
    const names: Record<ScriptType, string> = {
      door: 'DoorController',
      pickup: 'PickupObject',
      elevator: 'ElevatorController',
      respawn: 'RespawnPoint',
      object_pool: 'ObjectPool',
      persistence: 'PersistenceManager',
      leaderboard: 'LeaderboardManager',
      interactable: 'InteractableObject',
      ui: 'UIController',
      player_tracking: 'PlayerTracker',
      vehicle: 'VehicleController',
      inventory: 'InventorySystem',
      quest: 'QuestManager',
      puzzle: 'PuzzleController',
      custom: 'CustomBehaviour',
    };
    return names[type];
  }

  private generateFallback(type: ScriptType, className: string, requirements?: string): string {
    return `using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Generated ${type} script for ${className}
 * ${requirements ?? 'No additional requirements specified'}
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class ${className} : UdonSharpBehaviour
{
    void Start()
    {
        Debug.Log("${className} initialized");
    }

    public override void Interact()
    {
        // Implement ${type} interaction logic
    }
}
`;
  }
}
