import Phaser from 'phaser';
export class BaseScene extends Phaser.Scene {
  constructor() { super('base'); }
  create(): void {
    const { width, height } = this.scale;
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b1c2d,0x0b1c2d,0x132d43,0x132d43,1); g.fillRect(0,0,width,height);
    // Star field and distant industrial skyline.
    for(let i=0;i<95;i++){ const x=(i*173)%width, y=(i*97)%Math.max(1,height*.62); this.add.circle(x,y, i%9===0?1.8:0.8,0x9bcce8,.45); }
    g.fillStyle(0x172b3b,1); g.fillRect(0,height*.68,width,height*.32);
    g.fillStyle(0x29465b,1); g.fillRect(0,height*.665,width,height*.025);
    this.drawHangar(width*.12,height*.43,180,145); this.drawHangar(width*.68,height*.48,210,120);
    this.add.rectangle(width*.5,height*.69,width*.7,5,0x4c7188).setAlpha(.8);
    this.add.text(28,height-34,'ORBITAL RESEARCH & LAUNCH COMPLEX  /  SECTOR 01',{fontFamily:'Arial',fontSize:'10px',color:'#82a9c5',letterSpacing:2});
    this.cameras.main.setBackgroundColor('#07111f');
  }
  private drawHangar(x:number,y:number,w:number,h:number):void {
    const g=this.add.graphics(); g.fillStyle(0x20384d,1);g.fillRoundedRect(x,y,w,h,7);g.lineStyle(2,0x52718a,1);g.strokeRoundedRect(x,y,w,h,7);
    g.fillStyle(0x101e2b,1);g.fillRect(x+15,y+24,w-30,h-24);g.lineStyle(2,0x42647c,1);g.strokeRect(x+15,y+24,w-30,h-24);
    for(let i=0;i<4;i++){g.lineStyle(1,0x35546a,.8);g.lineBetween(x+22+i*35,y+28,x+22+i*35,y+h-5);}
    this.add.text(x+12,y+6,'ASSEMBLY HANGAR',{fontSize:'9px',color:'#a9c7dc',fontStyle:'bold'});
  }
}