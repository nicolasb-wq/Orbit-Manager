import { describe, expect, it } from 'vitest';
import { calculateVehicleMetrics } from '../../src/domain/vehicles/metrics';
import { createEmptyBlueprint, validateBlueprint } from '../../src/domain/vehicles/blueprint';
describe('vehicle metrics',()=>{
  it('calculates mass, thrust, TWR and ideal delta-v from typed part instances',()=>{
    const blueprint=createEmptyBlueprint();
    blueprint.parts=[
      {instanceId:'tank',partId:'fuel-tank-m',x:0,y:0,rotationDeg:0,stage:0},
      {instanceId:'engine',partId:'engine-medium',x:0,y:-3,rotationDeg:0,stage:0}
    ];
    const result=calculateVehicleMetrics(blueprint);
    expect(result.dryMassKg).toBe(3550);
    expect(result.fuelMassKg).toBe(11600);
    expect(result.thrustN).toBe(420000);
    expect(result.twr).toBeGreaterThan(1);
    expect(result.deltaVKmS).toBeGreaterThan(0);
  });
  it('rejects a blueprint without an engine or tank',()=>{
    const blueprint=createEmptyBlueprint();
    expect(validateBlueprint(blueprint)).toContain('Das Fahrzeug enthält noch keine Bauteile.');
  });
});