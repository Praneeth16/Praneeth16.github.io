import {useState} from 'react';
import {SegmentedControl, SegmentedControlItem} from '@ui-sdk/react/segmented-control';
import {Playback, usePlayback} from './Playback';

const choices = ['Inkling 2 Mini','Dense example','Sparse example','Model A vs Model B race'];

export function visit(n: number) {
  if(n<=6) return { layer:n-1, phase:'Prelude', pass:0 };
  if(n>42) return { layer:n-25, phase:'Coda', pass:0 };
  const pass=Math.floor((n-7)/12)+1;
  return { layer:6+(n-7)%12, phase:'Pass '+pass, pass };
}

export default function Part2ArchitectureStepper(){
  const [mode,setMode]=useState(0);
  const [lens,setLens]=useState(false);
  const ink=mode===0;
  const state=usePlayback(19,ink?48:mode===3?4:24,ink?420:850);
  const {step}=state;
  const {layer,phase,pass}=visit(step);
  const physical=ink?layer:step-1;
  return <figure className="lab">
    <figcaption><span className="label">01 / Layer explorer</span>Move between visits 18 and 19 to see the loop restart.</figcaption>
    <SegmentedControl aria-label="Select architecture comparison" className="choices" value={String(mode)}
      onValueChange={v=>{if(v!==null){setMode(+v);state.jump(+v===0?19:1)}}}>
      {choices.map((name,i)=><SegmentedControlItem key={i} value={String(i)}>{name}</SegmentedControlItem>)}
    </SegmentedControl>
    {mode===3 ? <>
      {['Model A: four distinct blocks','Model B: one shared block looped four times'].map((name,i)=>
        <div key={name}>
          <h3>{name}</h3>
          <div className="tiles">{[1,2,3,4].map(n=><span key={n} className={n===step?'here':n<step?'seen':''}>W{i?1:n}</span>)}</div>
          <p className="fine">{i?'100M':'400M'} stored block weights · {step} of 4 steps complete</p>
        </div>)}
      <p>Both examples use 100M weights per block. Equal work here says nothing about equal accuracy.</p>
    </> : <>
      <h3>{ink?'48 = 6 + 3 x 12 + 6':'24 visits to 24 different layers'}</h3>
      <p className="fine">Stored layers · numbered 0 to 23</p>
      <div className="tiles stack">{Array.from({length:24},(_,i)=>
        <span key={i} className={physical===i?'here':i<physical||(ink&&step>18&&i<=17)?'seen':''}>{i}</span>)}</div>
      <p className="stage-caption"><strong>{ink ? phase : 'Single pass'} · Layer {physical} · Visit {step}</strong><br/>
        {!ink ? (mode===1?'Each token uses a dense feed-forward network.':'A router picks a subset of experts. Each layer still runs once.')
          :step<=6?'This state will feed every pass.':step>42?'The coda reads the final pass. After visit 48 the output head scores the next token.'
          :pass===1?'First visit to this layer. Save its keys and values for the next token.'
          :'Same weights as visit '+(step-12)+'. Read messages from pass '+(pass-1)+' and keep a separate cache for this visit.'}</p>
    </>}
    <Playback state={state} label="Scrub layer visit"/>
    {ink ? <>
      <div className="chips">{[6,18,19,30,31,42,48].map(n=><button key={n} aria-pressed={n===step} onClick={()=>state.jump(n)}>Visit {n}</button>)}</div>
      <label className="lens"><input type="checkbox" checked={lens} onChange={e=>setLens(e.target.checked)}/> Goodfire d_2027 lens</label>
      {lens && <p className="fine"><strong>Goodfire lens active.</strong> {physical===17 ?
        (pass===3?'At visit 42 the researchers observed a negative spike. They suggest this clears a signal used by later passes.':'At this visit Goodfire observed a strong positive signal that later passes can read.')
        :'Choose visit 18, 30 or 42. Each is layer 17, which Goodfire numbers 18.'} <a href="https://www.goodfire.com/research/interpreting-inkling-2-mini/">Study, Figure 7</a></p>}
    </> : <p className="fine">Illustrative comparison only. These are simplified stacks, independent of any specific Qwen checkpoint.</p>}
  </figure>;
}
