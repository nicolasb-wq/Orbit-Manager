export type PartCategory='command'|'tank'|'engine'|'structure'|'utility';
export type VehicleType='launcher'|'capsule'|'orbiter'|'lander'|'satellite';
export interface AttachmentPoint{id:string;x:number;y:number;kind:'top'|'bottom'|'radial'}
export interface PartDefinition{id:string;name:string;category:PartCategory;massKg:number;cost:number;widthM:number;heightM:number;thrustN?:number;ispSeconds?:number;fuelKg?:number;attachments:AttachmentPoint[]}
export interface PartInstance{instanceId:string;partId:string;x:number;y:number;rotationDeg:number;stage:number}
export interface PartConnection{id:string;parentInstanceId:string;parentAttachmentId:string;childInstanceId:string;childAttachmentId:string}
export interface VehicleBlueprint{schemaVersion:2;id:string;name:string;type:VehicleType;createdAt:string;parts:PartInstance[];connections:PartConnection[]}
export interface VehicleMetrics{dryMassKg:number;fuelMassKg:number;totalMassKg:number;thrustN:number;twr:number;deltaVKmS:number;cost:number}