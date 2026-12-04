import Phaser from 'phaser';
import './styles.css';
import { BaseScene } from './scenes/BaseScene';
import { EditorScene } from './scenes/EditorScene';
import { PART_CATALOG } from './domain/parts/catalog';
import { calculateVehicleMetrics } from './domain/vehicles/metrics';

const game = new Phaser.Game({
  type: Phaser.CANVAS, parent: 'game-root', width: 1100, height: 620,
  backgroundColor: '#07111f', scene: [BaseScene, EditorScene],
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, pixelArt: false, roundPixels: false }
});
const $ = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-scene]')];
const title=$<HTMLElement>('scene-title'), hint=$<HTMLElement>('scene-hint');
const basePanel=$<HTMLElement>('base-panel'), editorPanel=$<HTMLElement>('editor-panel');
function setScene(name:'base'|'editor'):void {
  game.scene.start(name);tabs.forEach(tab=>tab.classList.toggle('active',tab.dataset.scene===name));
  title.textContent=name==='base'?'Raumfahrtbasis':'Fahrzeugkonstruktion';
  hint.textContent=name==='base'?'Wähle Konstruktion, um eine Rakete aus Modulen aufzubauen.':'Bauteil wählen und platzieren. Vorhandene Teile ziehen; R dreht, 1–4 weisen Stufen zu.';
  basePanel.hidden=name!=='base';editorPanel.hidden=name!=='editor';
}
tabs.forEach(tab=>tab.addEventListener('click',()=>setScene(tab.dataset.scene as 'base'|'editor')));
$('open-editor').addEventListener('click',()=>setScene('editor'));
const partList=$<HTMLElement>('part-list');
let selected='fuel-tank-m';
function renderParts():void {
  partList.innerHTML=PART_CATALOG.map(part=>`<button class="part-choice ${part.id===selected?'selected':''}" data-part="${part.id}"><span>${part.name}</span><small>${(part.massKg).toLocaleString('de-DE')} kg</small></button>`).join('');
  partList.querySelectorAll<HTMLButtonElement>('[data-part]').forEach(button=>button.addEventListener('click',()=>{
    selected=button.dataset.part!;(game.scene.getScene('editor') as EditorScene).setSelectedPart(selected);renderParts();
  }));
}
renderParts();
$('undo-part').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).undo());
$('rotate-part').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).rotateSelected());
$('mirror-part').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).mirrorSelected());
$('stage-down').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).changeSelectedStage(-1));
$('stage-up').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).changeSelectedStage(1));
$('save-blueprint').addEventListener('click',()=>(game.scene.getScene('editor') as EditorScene).save());
game.events.on('blueprint:changed',(blueprint:any)=>{
  const metrics=calculateVehicleMetrics(blueprint);
  $('editor-stats').innerHTML=`<div>Trockenmasse<strong>${metrics.dryMassKg.toFixed(0)} kg</strong></div><div>Treibstoff<strong>${metrics.fuelMassKg.toFixed(0)} kg</strong></div><div>Schub<strong>${(metrics.thrustN/1000).toFixed(0)} kN</strong></div><div>Delta-v (ideal)<strong>${metrics.deltaVKmS.toFixed(2)} km/s</strong></div><div>Start-TWR<strong>${metrics.twr.toFixed(2)}</strong></div><div>Kosten<strong>${metrics.cost.toLocaleString('de-DE')} $</strong></div>`;
});
game.events.on('blueprint:saved',(name:string)=>{$('save-status').textContent=`„${name}“ wurde lokal gespeichert.`;});
game.events.on('blueprint:save-error',(errors:string[])=>{$('save-status').textContent=errors.join(' ');});
game.events.once('ready',()=>setScene('base'));
