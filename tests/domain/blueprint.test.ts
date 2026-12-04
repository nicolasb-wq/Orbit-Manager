import { describe, expect, it } from 'vitest';
import { createEmptyBlueprint, validateBlueprint } from '../../src/domain/vehicles/blueprint';
describe('blueprint validation',()=>{
  it('accepts a tank and an engine',()=>{
    const blueprint=createEmptyBlueprint();
    blueprint.parts=[
      {instanceId:'t',partId:'fuel-tank-s',x:0,y:0,rotationDeg:0,stage:0},
      {instanceId:'e',partId:'engine-small',x:0,y:2,rotationDeg:0,stage:0}
    ];
    expect(validateBlueprint(blueprint)).toEqual([]);
  });
  it('rejects non-finite coordinates',()=>{
    const blueprint=createEmptyBlueprint();
    blueprint.parts=[{instanceId:'t',partId:'fuel-tank-s',x:NaN,y:0,rotationDeg:0,stage:0}];
    expect(validateBlueprint(blueprint)).toContain('Bauteilposition oder Rotation ist ungültig.');
  });
});