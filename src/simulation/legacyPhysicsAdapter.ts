export interface LegacyRocketStats {
  massDry: number; massFuel: number; massTotal: number;
  totalDv: number; launchTwr: number; cost: number;
  partsCount: number; warnings: string[];
}
interface LegacyPhysicsApi { compute(design: unknown, options?: unknown): LegacyRocketStats; }
declare global { interface Window { OrbitLegacyPhysics?: LegacyPhysicsApi; } }

/**
 * Compatibility seam for regression checks against the existing physics.js.
 * Legacy mass is tonnes, delta-v is m/s and cost is credits; do not feed
 * 2.0 PartInstance objects directly into this function.
 */
export function calculateWithLegacyPhysics(legacyDesign: unknown): LegacyRocketStats {
  const api = window.OrbitLegacyPhysics;
  if (!api) throw new Error('Legacy-Physik ist nicht geladen.');
  return api.compute(legacyDesign);
}
export function legacyStatsToSI(stats: LegacyRocketStats) {
  return {
    dryMassKg: stats.massDry * 1000,
    fuelMassKg: stats.massFuel * 1000,
    totalMassKg: stats.massTotal * 1000,
    deltaVMs: stats.totalDv,
    thrustToWeight: stats.launchTwr,
    cost: stats.cost
  };
}