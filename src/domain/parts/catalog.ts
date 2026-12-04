import type { PartDefinition } from './types';

export const PART_CATALOG: PartDefinition[] = [
  { id:'command-capsule', name:'Crew-Kapsel', category:'command', massKg:4200, cost:48000, widthM:2.4, heightM:2.8, attachments:[{id:'bottom',x:0,y:1.4,kind:'bottom'}] },
  { id:'probe-core', name:'Sondenkern', category:'command', massKg:650, cost:12000, widthM:1.4, heightM:1.5, attachments:[{id:'bottom',x:0,y:.75,kind:'bottom'}] },
  { id:'fuel-tank-s', name:'Treibstofftank S', category:'tank', massKg:900, fuelKg:5200, cost:9000, widthM:1.8, heightM:3.2, attachments:[{id:'top',x:0,y:-1.6,kind:'top'},{id:'bottom',x:0,y:1.6,kind:'bottom'}] },
  { id:'fuel-tank-m', name:'Treibstofftank M', category:'tank', massKg:1900, fuelKg:11600, cost:17000, widthM:2.4, heightM:4.2, attachments:[{id:'top',x:0,y:-2.1,kind:'top'},{id:'bottom',x:0,y:2.1,kind:'bottom'}] },
  { id:'engine-small', name:'Triebwerk K-1', category:'engine', massKg:820, thrustN:165000, ispSeconds:285, cost:22000, widthM:1.8, heightM:1.6, attachments:[{id:'top',x:0,y:-.8,kind:'top'}] },
  { id:'engine-medium', name:'Triebwerk K-2', category:'engine', massKg:1650, thrustN:420000, ispSeconds:315, cost:52000, widthM:2.4, heightM:2.0, attachments:[{id:'top',x:0,y:-1,kind:'top'}] },
  { id:'fairing', name:'Nutzlastverkleidung', category:'structure', massKg:480, cost:8000, widthM:2.6, heightM:2.2, attachments:[{id:'bottom',x:0,y:1.1,kind:'bottom'}] },
  { id:'solar-panel', name:'Solarpanel', category:'utility', massKg:85, cost:3500, widthM:3.2, heightM:.18, attachments:[{id:'radial',x:0,y:0,kind:'radial'}] }
];
export const getPart = (id: string) => PART_CATALOG.find(part => part.id === id);