import { getPart } from '../parts/catalog';
import type { VehicleBlueprint } from '../parts/types';
export function validateBlueprint(blueprint: VehicleBlueprint): string[] {
  const errors: string[] = [];
  if (!blueprint.name.trim()) errors.push('Der Bauplan benötigt einen Namen.');
  if (blueprint.parts.length === 0) errors.push('Das Fahrzeug enthält noch keine Bauteile.');
  for (const part of blueprint.parts) {
    if (!getPart(part.partId)) errors.push(`Unbekanntes Bauteil: ${part.partId}`);
    if (![part.x, part.y, part.rotationDeg].every(Number.isFinite)) errors.push('Bauteilposition oder Rotation ist ungültig.');
  }
  if (!blueprint.parts.some(part => getPart(part.partId)?.category === 'engine')) errors.push('Mindestens ein Triebwerk wird benötigt.');
  if (!blueprint.parts.some(part => getPart(part.partId)?.category === 'tank')) errors.push('Mindestens ein Treibstofftank wird benötigt.');
  return errors;
}
export function createEmptyBlueprint(name = 'Neue Trägerrakete'): VehicleBlueprint {
  return { schemaVersion: 1, id: crypto.randomUUID(), name, type: 'launcher', createdAt: new Date().toISOString(), parts: [] };
}