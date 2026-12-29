export type Position={row:number;x:number;width:number;pitch:number}
// Hermes 3000 manual, "Margin release": the lock follows the bell
// by approximately seven spaces. Klimper returns at that stop.
export const warningColumn=(columns:number)=>Math.max(1,columns-7)

// The type guide is fixed. Paper can extend beyond the desk, even on a phone.
export function travel(cellCentre:number,width:number){
  return width/2-cellCentre
}

// Going back to an earlier line must raise the blank part above it again.
// Use absolute measured coordinates, so fractional line heights cannot drift.
export function feed(rowCentre:number,printCentre:number){
  const offset=printCentre-rowCentre
  return {padding:Math.max(0,offset),scroll:Math.max(0,-offset)}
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
