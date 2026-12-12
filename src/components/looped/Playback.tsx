import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';

export function usePlayback(initial: number, max: number, delay = 850) {
  const [step, setStep] = useState(initial);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (step >= max) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setStep(step + 1), delay);
    return () => window.clearTimeout(timer);
  }, [step, max, delay, playing]);
  function jump(n:number) {
    setPlaying(false);
    setStep(n);
  }
  function toggle() {
    if (!playing && step === max) setStep(1);
    setPlaying(!playing);
  }
  return { step, playing, jump, toggle, max };
}

export function Playback({ state, label }: { state: ReturnType<typeof usePlayback>; label: string }) {
  const { step, playing, jump, toggle, max } = state;
  return <div className="playback">
    <button className="play" onClick={toggle}>
      {playing ? <Pause size={15}/> : <Play size={15}/>}
      {playing ? 'Pause' : step === max ? 'Replay' : 'Play'}
    </button>
    <button onClick={()=>jump(step-1)} disabled={step===1} aria-label="Previous step"><ChevronLeft size={17}/></button>
    <input aria-label={label} type="range" min={1} max={max} value={step} onChange={e=>jump(+e.target.value)}/>
    <button onClick={()=>jump(step+1)} disabled={step===max} aria-label="Next step"><ChevronRight size={17}/></button>
    <span>{step} / {max}</span>
  </div>;
}
