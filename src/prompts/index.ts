import type { PromptTemplate } from '../types/index.js';

export const PROMPTS: PromptTemplate[] = [
  {
    id: 'door',
    name: 'Door Script',
    description: 'Generate an interactive door with open/close animation and networking',
    variables: ['doorType', 'openAngle', 'requiresKey'],
    content: `Create a UdonSharp door script with:
- {{doorType}} door type (swing/slide)
- Open angle: {{openAngle}} degrees
- Requires key: {{requiresKey}}
- Synced open/close state across all players
- Smooth animation using Lerp
- Interaction via VRChat Interact or trigger
- Ownership transfer on interaction
- Manual sync mode with RequestSerialization()`,
  },
  {
    id: 'pickup',
    name: 'Pickup Object',
    description: 'Generate a networked pickup object script',
    variables: ['objectName', 'returnOnDrop', 'useGravity'],
    content: `Create a UdonSharp pickup script for {{objectName}}:
- Return on drop: {{returnOnDrop}}
- Use gravity: {{useGravity}}
- Handle OnPickup and OnDrop events
- Sync position when dropped
- Ownership management
- Optional respawn timer`,
  },
  {
    id: 'vehicle',
    name: 'Vehicle Controller',
    description: 'Generate a vehicle/station controller script',
    variables: ['vehicleType', 'maxSpeed', 'seatCount'],
    content: `Create a UdonSharp vehicle controller:
- Type: {{vehicleType}}
- Max speed: {{maxSpeed}}
- Seats: {{seatCount}}
- VRCStation integration
- Player enter/exit handling
- Synced vehicle state
- Input handling for driver`,
  },
  {
    id: 'inventory',
    name: 'Inventory System',
    description: 'Generate an inventory management script',
    variables: ['maxSlots', 'persistItems'],
    content: `Create a UdonSharp inventory system:
- Max slots: {{maxSlots}}
- Persist items: {{persistItems}}
- Add/remove/check items
- PlayerData persistence if enabled
- UI integration hooks
- Networked item sharing`,
  },
  {
    id: 'quest',
    name: 'Quest System',
    description: 'Generate a quest tracking script',
    variables: ['questCount', 'persistProgress'],
    content: `Create a UdonSharp quest system:
- Number of quests: {{questCount}}
- Persist progress: {{persistProgress}}
- Quest states: locked, active, completed
- Objective tracking
- Reward distribution
- PlayerData for cross-session progress`,
  },
  {
    id: 'puzzle',
    name: 'Puzzle Controller',
    description: 'Generate a puzzle game script',
    variables: ['puzzleType', 'playerCount'],
    content: `Create a UdonSharp puzzle controller:
- Puzzle type: {{puzzleType}}
- Designed for {{playerCount}} players
- Deterministic state machine
- Manual sync for state changes
- Win/lose conditions
- Reset functionality`,
  },
  {
    id: 'interaction',
    name: 'Interaction System',
    description: 'Generate a generic interactable script',
    variables: ['interactionType', 'cooldown'],
    content: `Create a UdonSharp interactable:
- Interaction type: {{interactionType}}
- Cooldown: {{cooldown}} seconds
- Visual/audio feedback
- Networked interaction state
- Permission checks (owner/master)`,
  },
  {
    id: 'networking-review',
    name: 'Networking Review',
    description: 'Prompt for reviewing networking architecture',
    variables: ['projectDescription'],
    content: `Review the networking architecture for:
{{projectDescription}}

Analyze:
1. Ownership model and transfer points
2. Synced variable count and modes
3. Event flow (local vs networked)
4. Bandwidth estimates at 16/32/80 players
5. Persistence strategy
6. Anti-cheat considerations
7. Recommendations for optimization`,
  },
  {
    id: 'optimization-review',
    name: 'Optimization Review',
    description: 'Prompt for performance and sync optimization',
    variables: ['code'],
    content: `Optimize this UdonSharp code for performance and networking:

\`\`\`csharp
{{code}}
\`\`\`

Review:
1. Unsupported API usage
2. Update() loop efficiency
3. Sync variable packing opportunities
4. String/allocations in hot paths
5. GetComponent/Find calls
6. Recommended sync modes
7. Estimated bandwidth per player`,
  },
];

export function getPrompt(id: string): PromptTemplate | undefined {
  return PROMPTS.find((p) => p.id === id);
}

export function renderPrompt(id: string, variables: Record<string, string>): string | undefined {
  const prompt = getPrompt(id);
  if (!prompt) return undefined;

  let content = prompt.content;
  for (const [key, value] of Object.entries(variables)) {
    content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  return content;
}
