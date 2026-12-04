import { describe, expect, it } from 'vitest';
import { createEmptyBlueprint } from '../../src/domain/vehicles/blueprint';
import { createFlightPlan, createStagingState, separateCurrentStage } from '../../src/domain/vehicles/flightPlan';

function twoStageVehicle() {
  const blueprint = createEmptyBlueprint('Zweistufiger Test');
  blueprint.parts = [
    { instanceId:'booster-tank', partId:'fuel-tank-s', x:0, y:0, rotationDeg:0, stage:0 },
    { instanceId:'booster-engine', partId:'engine-small', x:0, y:-2, rotationDeg:0, stage:0 },
    { instanceId:'fairing', partId:'fairing', x:0, y:3, rotationDeg:0, stage:1 },
    { instanceId:'upper-tank', partId:'fuel-tank-m', x:0, y:4, rotationDeg:0, stage:2 },
    { instanceId:'upper-engine', partId:'engine-medium', x:0, y:1, rotationDeg:0, stage:2 },
    { instanceId:'capsule', partId:'command-capsule', x:0, y:7, rotationDeg:0, stage:3 }
  ];
  return blueprint;
}
describe('staged flight preparation', () => {
  it('builds ordered powered stages with remaining-stack mass', () => {
    const plan = createFlightPlan(twoStageVehicle());
    expect(plan.ready).toBe(true);
    expect(plan.stages.map(stage => stage.stageNumber)).toEqual([0,1,2]);
    expect(plan.stages[0].remainingPartIds).toHaveLength(6);
    expect(plan.stages[1].separationOnly).toBe(true);
    expect(plan.stages[2].remainingPartIds).toHaveLength(3);
    expect(plan.payloadPartIds).toEqual(['capsule']);
    expect(plan.stages[0].fuelMassKg).toBe(5200);
    expect(plan.stages[1].fuelMassKg).toBe(11600);
    expect(plan.stages[0].estimatedBurnSeconds).toBeGreaterThan(0);
  });
  it('separates the current stage and retains the upper vehicle', () => {
    const plan = createFlightPlan(twoStageVehicle());
    const first = createStagingState(plan);
    const second = separateCurrentStage(plan, first);
    expect(second.separatedPartIds).toEqual(['booster-tank','booster-engine']);
    expect(second.stageIndex).toBe(1);
    expect(second.active).toBe(true);
    const fairingDrop = separateCurrentStage(plan, second);
    expect(fairingDrop.separatedPartIds).toContain('fairing');
    const upperDrop = separateCurrentStage(plan, fairingDrop);
    expect(upperDrop.separatedPartIds).toHaveLength(5);
    expect(upperDrop.active).toBe(false);
  });
  it('blocks preparation if an engine stage has no local fuel', () => {
    const blueprint = twoStageVehicle();
    blueprint.parts = blueprint.parts.filter(part => part.instanceId !== 'booster-tank');
    const plan = createFlightPlan(blueprint);
    expect(plan.ready).toBe(false);
    expect(plan.errors.join(' ')).toContain('keinen eigenen Treibstofftank');
  });
});
