import Phaser from 'phaser';
import './styles.css';
import { BaseScene } from './scenes/BaseScene';
import { EditorScene } from './scenes/EditorScene';
import { PART_CATALOG } from './domain/parts/catalog';
import { calculateVehicleMetrics } from './domain/vehicles/metrics';
import { createFlightPlan, createStagingState, separateCurrentStage, type FlightPlan, type StagingState } from './domain/vehicles/flightPlan';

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
  const other=name==='base'?'editor':'base';
  if(game.scene.isActive(other))game.scene.sleep(other);
  if(game.scene.isSleeping(name))game.scene.wake(name);
  else if(!game.scene.isActive(name))game.scene.start(name);
  tabs.forEach(tab=>tab.classList.toggle('active',tab.dataset.scene===name));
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
let currentPlan:FlightPlan|null=null;
let stagingState:StagingState|null=null;
function renderFlightPlan():void {
  const output=$<HTMLElement>('flight-plan-output');
  const separate=$<HTMLButtonElement>('separate-stage');
  if(!currentPlan){output.textContent='Noch keine Flugvorbereitung durchgeführt.';separate.disabled=true;return;}
  const errors=currentPlan.errors.map(error=>'<p class="flight-error">✕ '+error+'</p>').join('');
  const warnings=currentPlan.warnings.map(warning=>'<p class="flight-warning">⚠ '+warning+'</p>').join('');
  const stages=currentPlan.stages.map((stage,index)=>'<div class="flight-stage"><strong>Stufe '+(stage.stageNumber+1)+(stagingState?.stageIndex===index&&stagingState.active?' · AKTIV':'')+'</strong>'+(stage.separationOnly?'Passive Trennstufe · Verkleidung/Module abwerfen':(stage.thrustN/1000).toFixed(0)+' kN Schub · '+stage.twr.toFixed(2)+' TWR · '+stage.fuelMassKg.toLocaleString('de-DE')+' kg Treibstoff · '+stage.estimatedBurnSeconds.toFixed(1)+' s Brennzeit · '+stage.deltaVKmS.toFixed(2)+' km/s ideal')+'</div>').join('');
  const stateText=stagingState?.active?'<p class="flight-success">Sequenz aktiv: Stufe '+(currentPlan.stages[stagingState.stageIndex].stageNumber+1)+' ist als Nächstes an der Reihe.</p>':'<p class="flight-success">Alle angetriebenen Stufen wurden getrennt. Nutzlast verbleibt.</p>';
  output.innerHTML=errors+warnings+stages+(currentPlan.ready?stateText:'')+'<p class="small-note">'+currentPlan.payloadPartIds.length+' Nutzlast-/Restmodule verbleiben nach den angetriebenen Stufen.</p>';
  separate.disabled=!currentPlan.ready||!stagingState?.active;
}
$('prepare-flight').addEventListener('click',()=>{
  const blueprint=(game.scene.getScene('editor') as EditorScene).getBlueprint();
  currentPlan=createFlightPlan(blueprint);
  stagingState=currentPlan.ready?createStagingState(currentPlan):null;
  $('flight-prep').hidden=false;
  renderFlightPlan();
});
$('separate-stage').addEventListener('click',()=>{
  if(currentPlan&&stagingState){stagingState=separateCurrentStage(currentPlan,stagingState);renderFlightPlan();}
});
game.events.on('blueprint:changed',(blueprint:any)=>{
  currentPlan=null;stagingState=null;$('flight-prep').hidden=true;
  const metrics=calculateVehicleMetrics(blueprint);
  $('editor-stats').innerHTML=`<div>Trockenmasse<strong>${metrics.dryMassKg.toFixed(0)} kg</strong></div><div>Treibstoff<strong>${metrics.fuelMassKg.toFixed(0)} kg</strong></div><div>Schub<strong>${(metrics.thrustN/1000).toFixed(0)} kN</strong></div><div>Delta-v (ideal)<strong>${metrics.deltaVKmS.toFixed(2)} km/s</strong></div><div>Start-TWR<strong>${metrics.twr.toFixed(2)}</strong></div><div>Kosten<strong>${metrics.cost.toLocaleString('de-DE')} $</strong></div>`;
});
game.events.on('blueprint:saved',(name:string)=>{$('save-status').textContent=`„${name}“ wurde lokal gespeichert.`;});
game.events.on('blueprint:save-error',(errors:string[])=>{$('save-status').textContent=errors.join(' ');});
game.events.once('ready',()=>setScene('base'));
