import { visit } from './visit';

// Project a row of layer planes onto a common signal axis.
export const xAt = (layer:number) => layer < 6 ? 53 + 10*layer :
  layer < 18 ? 193.5 + (layer-6)*23 : 537 + (layer-18)*10;
export const yAt = (x:number) => 184 - (x-320)*.38;
export const layers = Array.from({length:24},(_,i)=>xAt(i));
export const axis = 'M16 299.52 L624 68.48';
export const turn = (i=0) => `M472 126.24 C${613+i*5} ${72.66-i*1.9} ${659+i*6} ${212.5+i*1.72} 484 ${279+i*4} L274 ${358.8+i*4} C${112-i*6} ${420.36+i*6.28} ${14-i*5} ${300.28+i*1.9} 168 241.76`;
export const interval = 198;
const returnTime = 1660;
const gap = returnTime / interval;
// Time is measured in ordinary layer intervals. Between passes, the signal
// travels the return arc without counting any extra layer visits.
export const timeAt = (step:number) => step - 1 + (step>18 ? gap : 0) + (step>30 ? gap : 0);
export const start = -2;
export const period = timeAt(48) + 6 - start;
export function frameAt(t:number) {
  const returning = [18,30].find(n=>t>=timeAt(n) && t<timeAt(n+1));
  const step = returning ?? Math.max(1,Math.min(48,1+Math.floor(t-(t>=timeAt(31)?2*gap:t>=timeAt(19)?gap:0)+1e-8)));
  const {layer,phase} = visit(step);
  const f = t - timeAt(step);
  let x = xAt(layer);
  let arc = -1;
  if (returning) {
    if(f < 1) x += f*(472-x);
    else if(f < gap) arc = (f-1)/(gap-1);
    else x = 168 + (f-gap)*(xAt(6)-168);
  } else if(t<0) x = 53 + t*18.5;
  else if(step===48) x += Math.min(2,f)*18.5;
  else x += (xAt(layer+1)-x)*f;
  return {x,arc,step,phase:t<0?'Input':t>=timeAt(48)+2?'Output':returning && f>0?'Loop back':phase};
}
