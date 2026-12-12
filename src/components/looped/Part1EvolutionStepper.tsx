import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { Playback, usePlayback } from './Playback';

const modes = [
  ['Original (2017)',12,'12 = 6 Enc + 6 Dec','Six encoder layers read the source. Six decoder layers generate the translation, looking back at the encoder. The encoder runs once per source.'],
  ['BERT vs GPT-2 vs T5',5,'Which positions can the model see?','The highlighted cells show visible input positions. T5 also has a causal decoder that can read the whole encoded source.'],
  ['Universal (ACT)',6,'Different tokens can stop early','In this illustrative example, the darker tokens still need a step. A learned halting score decides when each token stops updating.'],
  ['ALBERT (12x reuse)',12,'12 visits from 1 layer','In a fully shared 12-layer configuration, the same weights act on a new state at each step. With equal layer shapes the block arithmetic stays the same.']
] as const;
const words = ['The','total','is','950','USD'];
export default function Part1EvolutionStepper(){
  const [mode,setMode] = useState(0);
  const [,max,title,body] = modes[mode];
  const state=usePlayback(4,max);
  const {step}=state;
  return <figure className="lab">
    <figcaption><span className="label">02 / Architecture explorer</span>Choose a design and advance one step.</figcaption>
    <SegmentedControl className="choices" aria-label="Select architecture stage" value={String(mode)}
      onValueChange={v=>{if(v!==null){setMode(+v);state.jump(1)}}}>
      {modes.map(([label],i)=><SegmentedControlItem key={label} value={String(i)}>{label}</SegmentedControlItem>)}
    </SegmentedControl>
    <h3>{title}</h3>
    {mode===1 ? ['BERT','GPT-2','T5 encoder'].map((name,i)=>
      <div className="family" key={name}><strong>{name}</strong><div className="tiles">
        {words.map((word,j)=><span key={word} className={j+1===step?'here':i===1&&j>=step?'':'seen'}>{word}</span>)}</div></div>)
      : mode===2 ? <div className="tiles">
        {words.map((word,j)=><span key={word} className={step<=[1,4,2,6,3][j]?'seen':''}>{word}</span>)}
      </div> : <div className="tiles stack">
        {Array.from({length:12},(_,i)=><span className={i+1===step?'here':i<step?'seen':''} key={i}>
          {mode===3?'W':(i<6?'E':'D')+(i%6+1)}
        </span>)}
      </div>}
    <p className="stage-caption">{mode===0 ? (step<=6?'Encoder layer '+step:'Decoder layer '+(step-6))
      :mode===1?'Selected position · '+words[step-1]:mode===2?'Tokens updating · '+[1,4,2,6,3].filter(n=>step<=n).length+' of 5'
      :'Shared layer W · visit '+step}</p>
    <Playback state={state} label="Scrub architecture step"/>
    <p>{body}</p>
    {mode===3 && <p className="fine">One twelfth of the layer weights, with all twelve computations still required.</p>}
  </figure>;
}
