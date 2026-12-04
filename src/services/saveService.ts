import type { VehicleBlueprint } from '../domain/parts/types';
const KEY = 'orbit-manager-2-blueprints';
interface SaveEnvelope { schemaVersion: 1; blueprints: VehicleBlueprint[]; }
export function loadBlueprints(): VehicleBlueprint[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SaveEnvelope;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.blueprints)) return [];
    return parsed.blueprints;
  } catch { return []; }
}
export function saveBlueprint(blueprint: VehicleBlueprint): void {
  const blueprints = loadBlueprints().filter(item => item.id !== blueprint.id);
  blueprints.push(blueprint);
  const envelope: SaveEnvelope = { schemaVersion: 1, blueprints };
  localStorage.setItem(KEY, JSON.stringify(envelope));
}