import { describe, expect, it } from 'vitest';
import { legacyStatsToSI, type LegacyRocketStats } from '../../src/simulation/legacyPhysicsAdapter';
describe('legacy physics unit adapter',()=>{
  it('converts legacy tonnes to SI kilograms and keeps m/s delta-v',()=>{
    const legacy:LegacyRocketStats={massDry:2.5,massFuel:7.5,massTotal:10,totalDv:3200,launchTwr:1.6,cost:12000,partsCount:4,warnings:[]};
    expect(legacyStatsToSI(legacy)).toEqual({dryMassKg:2500,fuelMassKg:7500,totalMassKg:10000,deltaVMs:3200,thrustToWeight:1.6,cost:12000});
  });
});