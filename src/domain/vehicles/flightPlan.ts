import { getPart } from '../parts/catalog';
import type { VehicleBlueprint } from '../parts/types';

const G0 = 9.80665;
export interface FlightStage {
  stageNumber: number;
  partIds: string[];
  enginePartIds: string[];
  discardedPartIds: string[];
  remainingPartIds: string[];
  dryMassKg: number;
  fuelMassKg: number;
  thrustN: number;
  ispSeconds: number;
  twr: number;
  estimatedBurnSeconds: number;
  deltaVKmS: number;
  warnings: string[];
}
export interface FlightPlan {
  ready: boolean;
  stages: FlightStage[];
  payloadPartIds: string[];
  errors: string[];
  warnings: string[];
}
export interface StagingState {
  stageIndex: number;
  separatedPartIds: string[];
  active: boolean;
}
export function createFlightPlan(blueprint: VehicleBlueprint): FlightPlan {
  const resolved = blueprint.parts.map(instance => ({ instance, definition: getPart(instance.partId) }))
    .filter((entry): entry is { instance: typeof blueprint.parts[number]; definition: NonNullable<ReturnType<typeof getPart>> } => Boolean(entry.definition));
  const errors: string[] = [];
  const warnings: string[] = [];
  if (resolved.length !== blueprint.parts.length) errors.push('Der Bauplan enthält unbekannte Bauteile.');
  const engineStages = [...new Set(resolved.filter(item => item.definition.category === 'engine').map(item => item.instance.stage))].sort((a,b) => a-b);
  if (!engineStages.length) errors.push('Es wurde kein Triebwerk für den Flug gefunden.');
  const stages: FlightStage[] = engineStages.map(stageNumber => {
    const stageParts = resolved.filter(item => item.instance.stage === stageNumber);
    const remaining = resolved.filter(item => item.instance.stage >= stageNumber);
    const engines = stageParts.filter(item => item.definition.category === 'engine');
    const fuelMassKg = stageParts.reduce((sum,item) => sum + (item.definition.fuelKg ?? 0),0);
    const dryMassKg = remaining.reduce((sum,item) => sum + item.definition.massKg,0);
    const remainingFuelKg = remaining.reduce((sum,item) => sum + (item.definition.fuelKg ?? 0),0);
    const thrustN = engines.reduce((sum,item) => sum + (item.definition.thrustN ?? 0),0);
    const ispSeconds = thrustN > 0
      ? engines.reduce((sum,item) => sum + (item.definition.ispSeconds ?? 0) * (item.definition.thrustN ?? 0),0) / thrustN
      : 0;
    const wetMassKg = dryMassKg + remainingFuelKg;
    const twr = wetMassKg > 0 ? thrustN / (wetMassKg * G0) : 0;
    const massFlowKgS = ispSeconds > 0 ? thrustN / (ispSeconds * G0) : 0;
    const estimatedBurnSeconds = massFlowKgS > 0 ? fuelMassKg / massFlowKgS : 0;
    const finalMassKg = wetMassKg - fuelMassKg;
    const deltaVKmS = ispSeconds > 0 && finalMassKg > 0 && wetMassKg > finalMassKg
      ? ispSeconds * G0 * Math.log(wetMassKg / finalMassKg) / 1000 : 0;
    const stageWarnings: string[] = [];
    if (fuelMassKg <= 0) stageWarnings.push(`Stufe ${stageNumber + 1}: kein Treibstoff im selben Stufenpaket wie das Triebwerk.`);
    if (twr > 0 && twr < 1) stageWarnings.push(`Stufe ${stageNumber + 1}: Start-TWR liegt unter 1,0.`);
    if (ispSeconds <= 0) stageWarnings.push(`Stufe ${stageNumber + 1}: spezifischer Impuls fehlt.`);
    warnings.push(...stageWarnings);
    return {
      stageNumber,
      partIds: stageParts.map(item => item.instance.instanceId),
      enginePartIds: engines.map(item => item.instance.instanceId),
      discardedPartIds: stageParts.map(item => item.instance.instanceId),
      remainingPartIds: remaining.map(item => item.instance.instanceId),
      dryMassKg, fuelMassKg, thrustN, ispSeconds, twr,
      estimatedBurnSeconds, deltaVKmS, warnings: stageWarnings
    };
  });
  const poweredPartIds = new Set(stages.flatMap(stage => stage.enginePartIds));
  const payloadPartIds = resolved.filter(item => !poweredPartIds.has(item.instance.instanceId) && !stages.some(stage => stage.discardedPartIds.includes(item.instance.instanceId))).map(item => item.instance.instanceId);
  if (stages.some(stage => stage.fuelMassKg <= 0)) errors.push('Mindestens eine angetriebene Stufe hat keinen eigenen Treibstofftank.');
  if (stages.some(stage => stage.thrustN <= 0 || stage.ispSeconds <= 0)) errors.push('Mindestens eine Stufe hat ungültige Triebwerksdaten.');
  return { ready: errors.length === 0, stages, payloadPartIds, errors, warnings };
}
export function createStagingState(plan: FlightPlan): StagingState {
  return { stageIndex: 0, separatedPartIds: [], active: plan.ready && plan.stages.length > 0 };
}
export function separateCurrentStage(plan: FlightPlan, state: StagingState): StagingState {
  if (!state.active || !plan.stages[state.stageIndex]) return state;
  const separated = new Set(state.separatedPartIds);
  plan.stages[state.stageIndex].discardedPartIds.forEach(id => separated.add(id));
  const nextIndex = state.stageIndex + 1;
  return { stageIndex: nextIndex, separatedPartIds: [...separated], active: nextIndex < plan.stages.length };
}
