import { getPart } from '../parts/catalog';
import type { VehicleBlueprint, VehicleMetrics } from '../parts/types';

const G0 = 9.80665;
export function calculateVehicleMetrics(blueprint: VehicleBlueprint): VehicleMetrics {
  const resolved = blueprint.parts.map(instance => ({ instance, definition: getPart(instance.partId) }))
    .filter((entry): entry is { instance: typeof blueprint.parts[number]; definition: NonNullable<ReturnType<typeof getPart>> } => Boolean(entry.definition));
  const dryMassKg = resolved.reduce((sum, item) => sum + item.definition.massKg, 0);
  const fuelMassKg = resolved.reduce((sum, item) => sum + (item.definition.fuelKg ?? 0), 0);
  const totalMassKg = dryMassKg + fuelMassKg;
  const thrustN = resolved.reduce((sum, item) => sum + (item.definition.thrustN ?? 0), 0);
  const twr = totalMassKg > 0 ? thrustN / (totalMassKg * G0) : 0;
  const cost = resolved.reduce((sum, item) => sum + item.definition.cost, 0);
  // First prototype: idealized single-burn estimate, ignoring drag and gravity losses.
  const engines = resolved.filter(item => item.definition.thrustN && item.definition.ispSeconds);
  const averageIsp = engines.length ? engines.reduce((sum, item) => sum + (item.definition.ispSeconds ?? 0), 0) / engines.length : 0;
  const deltaVKmS = fuelMassKg > 0 && dryMassKg > 0 && averageIsp > 0
    ? averageIsp * G0 * Math.log(totalMassKg / dryMassKg) / 1000 : 0;
  return { dryMassKg, fuelMassKg, totalMassKg, thrustN, twr, deltaVKmS, cost };
}