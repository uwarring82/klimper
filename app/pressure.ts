// A peak belongs to a completed keystroke, not to an arbitrary pointermove.
// Only the last few peaks are used, separately per pointer type, in RAM.
export function pressureSample(device:string, pressure:number) {
  if((device!=='touch' && device!=='pen') || !(pressure>0 && pressure<=1))return
  return pressure
}
export class PressureWindow {
  private readings = new Map<string,number[]>()
  observe(device:string,peak:number|undefined) {
    if(peak===undefined || pressureSample(device,peak)===undefined)return
    const values=this.readings.get(device)??[]
    values.push(peak)
    if(values.length>8)values.shift()
    this.readings.set(device,values)
    if(values.length<4)return
    const sorted=[...values].sort((a,b)=>a-b)
    // Reject constant sources (including 0.5), sensor noise and a lone outlier.
    if(sorted[sorted.length-2]-sorted[1]<.04)return
    return peak
  }
}
