import {useState} from 'react';
import {SegmentedControl, SegmentedControlItem} from '@ui-sdk/react/segmented-control';

export type Engine = {
  price:number; tps:number; tokens:number; retry:number; fallback:number; accepted:number;
};
function engine(price:number,tps:number,tokens:number,retry:number,fallback:number):Engine {
  return {price,tps,tokens,retry,fallback,accepted:100};
}

export const presets = [
  {label:'PDF and invoice extraction', name:'27B baseline', base:engine(7,240,400,4,3),
    mini:engine(7,650,400,2,2), util:40, fee:.008},
  {label:'Short doc Q&A', name:'27B baseline', base:engine(7,180,300,2,2),
    mini:engine(7,450,300,6,8), util:35, fee:.008},
  {label:'Ticket routing (control)', name:'4B baseline', base:engine(1.4,220,150,3,4),
    mini:engine(7,700,150,1,1), util:30, fee:.003},
];

export function cost(e:Engine, util:number, fee:number, demand?:number) {
  const capacity=3600*e.tps/(e.tokens*(1+e.retry/100));
  const requests=demand ?? capacity*util/100;
  const gpu=1000*e.price/requests;
  const extra=10*e.fallback*fee;
  return {capacity, requests, gpu, extra, total:(gpu+extra)*100/e.accepted, feasible:requests<=capacity};
}

export function breakEven(e:Engine, util:number, fee:number, target:number) {
  const budget=target*e.accepted/100-10*e.fallback*fee;
  if (budget<=0) return Infinity;
  return e.price*1000*e.tokens*(1+e.retry/100)/(3600*util/100*budget);
}

function Slider({label,value,set,min,max,step=1,unit=''}:{
  label:string;value:number;set:(v:number)=>void;min:number;max:number;step?:number;unit?:string;
}) {
  return <label className="slider"><span>{label} <b>{value}{unit}</b></span>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value}
      onChange={e=>set(+e.target.value)}/></label>;
}
const money=(n:number)=>'$'+n.toFixed(2);
const fields = [
  ['price','GPU cost ($/hour)',.1,30,.05],
  ['tps','Output tokens/s',10,3000,5],
  ['tokens','Tokens per attempt',10,3000,5],
  ['retry','Extra tries per 100',0,100,1],
  ['fallback','Fallbacks per 100',0,100,1],
  ['accepted','Accepted per 100',1,100,1],
] as const;

export default function DatabricksCostExplorer(){
  const [index,setIndex]=useState(0);
  const [base,setBase]=useState(presets[0].base);
  const [mini,setMini]=useState(presets[0].mini);
  const [util,setUtil]=useState(40);
  const [fee,setFee]=useState(.008);
  const [fixed,setFixed]=useState(false);
  const [demand,setDemand]=useState(500);
  function reset(i:number) {
    const p=presets[i];
    setIndex(i);setBase(p.base);setMini(p.mini);setUtil(p.util);setFee(p.fee);
    setFixed(false);setDemand(500);
  }
  const a=cost(base,util,fee,fixed?demand:undefined);
  const b=cost(mini,util,fee,fixed?demand:undefined);
  const ok=a.feasible && b.feasible;
  const target=breakEven(mini,util,fee,a.total);
  const delta=100*Math.abs(a.total-b.total)/Math.max(a.total,b.total);
  const names=[presets[index].name,'Inkling 2 Mini'];
  return <figure className="lab calculator">
    <figcaption><span className="label">02 / Cost calculator</span>Illustrative inputs · USD per 1,000 accepted results</figcaption>
    <SegmentedControl aria-label="Select enterprise workload preset" className="choices" value={String(index)}
      onValueChange={v=>{if(v!==null)reset(+v)}}>
      {presets.map((p,i)=><SegmentedControlItem key={i} value={String(i)}>{p.label}</SegmentedControlItem>)}
    </SegmentedControl>
    <div className="cost-grid">
      <div>
        <label className="lens"><input type="checkbox" checked={fixed} onChange={e=>setFixed(e.target.checked)}/> Same requests per hour</label>
        {fixed ? <Slider label="Incoming requests per hour" value={demand} min={50} max={5000} step={50} set={setDemand}/> :
          <Slider label="Busy share of paid time" value={util} min={5} max={100} step={5} unit="%" set={setUtil}/>}
        <Slider label="Mini output tokens/s" value={mini.tps} min={10} max={3000} step={5} set={tps=>setMini({...mini,tps})}/>
        <Slider label="Mini tokens per attempt" value={mini.tokens} min={10} max={3000} step={5} set={tokens=>setMini({...mini,tokens})}/>
        <Slider label="Mini results accepted" value={mini.accepted} min={1} max={100} unit="%" set={accepted=>setMini({...mini,accepted})}/>
      </div>
      <div className="result" aria-live="polite" aria-atomic="true">
        {[a,b].map((c,i)=><div key={i}>
          <strong>{names[i]}</strong>
          <div className="bar"><i style={{width:c.feasible?(100*c.total/Math.max(a.total,b.total))+'%':'0'}}/></div>
          <b>{c.feasible?money(c.total)+' / 1k':'Over capacity'}</b>
          <p>{c.feasible?Math.round(c.requests)+' requests/h':'Limit ≈ '+Math.floor(c.capacity)+' requests/h'}</p>
        </div>)}
        <p className="verdict">{!ok?'One replica cannot sustain this load.':
          money(a.total)===money(b.total)?'Equal to the nearest cent.':
          (b.total<a.total?'Mini wins by ':'Baseline wins by ')+(delta<1?'less than 1':delta.toFixed(0))+'%.'}</p>
        <p>{fixed?'At fixed traffic, spare capacity does not reduce the hourly bill.':
          isFinite(target)?'Mini breaks even at '+target.toFixed(1)+' output tokens/s.':'Fallback charges alone use the entire budget.'}</p>
      </div>
    </div>
    <details>
      <summary>View or change all assumptions</summary>
      <p>All prices and rates are examples. Use the same time window for each measurement.</p>
      <div className="settings">
        {[base,mini].map((e,i)=><fieldset key={i}>
          <legend>{names[i]}</legend>
          {fields.map(([key,label,min,max,step])=>
            <Slider key={key} label={label} value={e[key]} min={min} max={max} step={step}
              set={v=>(i?setMini:setBase)({...e,[key]:v})}/>)}
        </fieldset>)}
      </div>
      <Slider label="Cost per fallback ($)" value={fee} min={0} max={.1} step={.001} set={setFee}/>
      <p className="fine">Per 1,000 incoming requests, before dividing by the accepted fraction</p>
      {[a,b].map((c,i)=><p key={i} className="fine"><strong>{names[i]}</strong> {c.feasible?money(c.gpu)+' GPU + '+money(c.extra)+' fallback':'Over capacity'}</p>)}
    </details>
    <button className="reset" onClick={()=>reset(index)}>Reset this example</button>
  </figure>;
}
