import Phaser from 'phaser';
import { getPart } from '../domain/parts/catalog';
import { calculateVehicleMetrics } from '../domain/vehicles/metrics';
import { validateBlueprint } from '../domain/vehicles/blueprint';
import type { VehicleBlueprint } from '../domain/parts/types';
import { createEmptyBlueprint } from '../domain/vehicles/blueprint';
import { saveBlueprint } from '../services/saveService';

export class EditorScene extends Phaser.Scene {
  private blueprint: VehicleBlueprint = createEmptyBlueprint();
  private selectedPartId = 'fuel-tank-m';
  private scaleFactor = 42;
  private originX = 0;
  private originY = 0;
  private drawing!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;
  constructor(){super('editor');}
  create():void {
    this.drawing=this.add.graphics();
    this.hudText=this.add.text(18,16,'',{fontSize:'10px',color:'#80b9d1',letterSpacing:2}).setDepth(5);
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
      if(pointer.button!==0 || pointer.x<0 || pointer.y<0)return;
      const x=Math.round((pointer.x-this.originX)/this.scaleFactor*2)/2;
      const y=Math.round((this.originY-pointer.y)/this.scaleFactor*2)/2;
      const item=getPart(this.selectedPartId); if(!item)return;
      this.blueprint.parts.push({instanceId:crypto.randomUUID(),partId:item.id,x,y,rotationDeg:0,stage:0});
      this.renderBlueprint(); this.game.events.emit('blueprint:changed',this.blueprint);
    });
    this.scale.on('resize',()=>this.renderBlueprint());
    this.renderBlueprint();
  }
  setSelectedPart(id:string):void { this.selectedPartId=id; }
  undo():void { this.blueprint.parts.pop();this.renderBlueprint();this.game.events.emit('blueprint:changed',this.blueprint); }
  save():void {
    const errors=validateBlueprint(this.blueprint);
    if(errors.length){this.game.events.emit('blueprint:save-error',errors);return;}
    saveBlueprint(this.blueprint);this.game.events.emit('blueprint:saved',this.blueprint.name);
  }
  private renderBlueprint():void {
    if(!this.drawing)return;
    const w=this.scale.width,h=this.scale.height;this.originX=w/2;this.originY=h*.83;
    this.drawing.clear();this.drawing.fillStyle(0x07111f,1);this.drawing.fillRect(0,0,w,h);
    this.drawing.lineStyle(1,0x183149,.7);
    for(let x=0;x<w;x+=this.scaleFactor/2)this.drawing.lineBetween(x,0,x,h);
    for(let y=0;y<h;y+=this.scaleFactor/2)this.drawing.lineBetween(0,y,w,y);
    this.drawing.lineStyle(2,0x5c829b,1);this.drawing.lineBetween(this.originX,20,this.originX,h-18);
    this.drawing.lineStyle(2,0x36536a,1);this.drawing.lineBetween(18,this.originY,w-18,this.originY);
    for(const instance of this.blueprint.parts){
      const def=getPart(instance.partId);if(!def)continue;
      const px=this.originX+instance.x*this.scaleFactor,py=this.originY-instance.y*this.scaleFactor;
      const pw=def.widthM*this.scaleFactor,ph=def.heightM*this.scaleFactor;
      const color=def.category==='engine'?0xffa45b:def.category==='tank'?0x8fb7ca:def.category==='command'?0x5ed5e8:0x9b9ec9;
      this.drawing.fillStyle(color,1);this.drawing.lineStyle(2,0xd7e9f3,1);
      this.drawing.fillRoundedRect(px-pw/2,py-ph/2,pw,ph,Math.min(8,pw/5));this.drawing.strokeRoundedRect(px-pw/2,py-ph/2,pw,ph,Math.min(8,pw/5));
      this.drawing.fillStyle(0x14283a,1);this.drawing.fillRect(px-pw*.35,py-ph*.36,pw*.7,Math.max(3,ph*.08));
    }
    const metrics=calculateVehicleMetrics(this.blueprint);
    this.hudText.setText(['VEHICLE DESIGN / 2D EDITOR', `${this.blueprint.parts.length} MODULE · ${metrics.totalMassKg.toFixed(0)} kg · TWR ${metrics.twr.toFixed(2)}`]);
  }
  getBlueprint():VehicleBlueprint{return this.blueprint;}
}