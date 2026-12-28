export type Position={row:number;x:number;width:number;pitch:number}
export const warningColumn=(columns:number)=>Math.max(1,columns-Math.min(5,Math.max(1,Math.floor(columns*.16))))

export function travel(x:number,width:number,available:number){
  // On small screens compress the stroke equally across all columns. Keep the whole paper visible.
  return Math.max(0,Math.min(width,available))*(.5-Math.min(1,Math.max(0,x/Math.max(1,width))))
}
export class Margin {
  private row=-1
  private rang=false
  private near=false
  update(p:Position,typing:boolean){
    const changed=p.row!==this.row
    if(changed)this.rang=false
    const columns=Math.max(1,Math.floor((p.width+.1)/p.pitch))
    const near=Math.round(p.x/p.pitch)>=warningColumn(columns)
    const bell=typing && near && (changed||!this.near) && !this.rang
    if(bell)this.rang=true
    const advance=this.row>=0 && p.row>this.row && typing
    this.row=p.row
    this.near=near
    return {bell,advance,near,columns}
  }
}
