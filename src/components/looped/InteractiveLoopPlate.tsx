import { useState } from 'react';
import { Playback, usePlayback } from './Playback';

const phases = [
  ['Prelude', 6, 'Layers 0 to 5 run once. Each pass through the middle starts from this same output.'],
  ['Pass 1', 12, 'Layers 6 to 17 run for the first time. Their two block outputs become available to pass 2.'],
  ['Pass 2', 12, 'Layers 6 to 17 run again. This time, they can read the message from pass 1.'],
  ['Pass 3', 12, 'The same twelve layers now read from pass 2. The coda receives the result.'],
  ['Coda', 6, 'Layers 18 to 23 run once. The output head then scores the possible next tokens.']
] as const;
const parts = [
  ['Embedding','From text to vectors','Each token ID selects a learned vector with 2,304 numbers. That is the starting state for the decoder.'],
  ['Prelude','The starting state','Six layers process the input once. Their output stays available to every pass through the core.'],
  ['Gate g','Cross-pass gate g','On passes two and three, a learned controller mixes a message from the last pass with the current input. It can keep some features and suppress others.'],
  ['Self-attention','Where context comes from','A token draws information from itself and earlier positions. Each visit to a layer keeps its own history of keys and values.'],
  ['MoE / FFN','The feed-forward step','Shared top-8 of 128 NVFP4 experts in the middle layers. The router chooses eight for each token and can choose differently on a later pass.'],
  ['Residuals','Which updates survive?','Each group of six layers builds a running sum of updates. A learned reader can combine information from earlier groups with that local sum.'],
  ['Coda','The final six layers','The coda takes the last pass’s output and prepares it for the vocabulary prediction. It has its own weights.'],
  ['Output','One new token','The output head gives each vocabulary item a score. The decoder can pick the highest score or sample a token from the resulting distribution.'],
];

export default function InteractiveLoopPlate() {
  const state = usePlayback(3,5,3200);
  const [pick,setPick] = useState(2);
  const [,title,body] = parts[pick];
  return <figure className="lab">
    <figcaption><span className="label">01 / Inside one prediction</span>Choose a row to see what changes.</figcaption>
    <div className="layer-map" role="tablist" aria-label="Forward pass phase" aria-orientation="vertical">
      {phases.map(([name,count],i) =>
        <button key={name} role="tab" id={'phase'+i} aria-controls="phase-body"
          aria-label={name.toLowerCase()} aria-selected={state.step===i+1}
          tabIndex={state.step===i+1 ? 0 : -1}
          onKeyDown={e=>{
            const next = ({ArrowUp:(i+4)%5,ArrowDown:(i+1)%5,Home:0,End:4} as Record<string,number>)[e.key];
            if (next===undefined) return;
            e.preventDefault();
            state.jump(next+1);
            document.getElementById('phase'+next)?.focus();
          }}
          onClick={()=>state.jump(i+1)}>
          <span>{name}</span>
          <span className="bricks" aria-hidden="true">{Array.from({length:count},(_,j)=><i key={j}/>)}</span>
          <small>{['0–5','6–17','6–17','6–17','18–23'][i]}</small>
        </button>)}
    </div>
    <p className="stage-caption" role="tabpanel" id="phase-body" aria-labelledby={'phase'+(state.step-1)}>{phases[state.step-1][2]}</p>
    <Playback state={state} label="Forward pass phase number"/>
    <div className="inspect">
      <p className="label">Inspect a component</p>
      <div className="chips">{parts.map(([name],i)=>
        <button key={name} onClick={()=>{state.jump(state.step);setPick(i)}} aria-pressed={pick===i}>{name}</button>)}</div>
      <div aria-live="polite"><h3>{title}</h3><p>{body}</p></div>
    </div>
  </figure>;
}
