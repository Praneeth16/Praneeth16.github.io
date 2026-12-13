import {memo, useEffect, useRef, useState} from 'react';
import {Pause, Play, RotateCcw} from 'lucide-react';
import LayerArt from './LayerArt';
import {frameAt, interval, period, start, timeAt, yAt} from './trajectory';
import {visit} from './visit';
import './loop-figure.css';

const Planes = memo(LayerArt);

export default function LoopFigure() {
  const figure = useRef<HTMLElement>(null);
  const clock = useRef(start);
  const [running,setRunning] = useState(false);
  const [visible,setVisible] = useState(false);
  const [step,setStep] = useState(11);
  const [phase,setPhase] = useState('Pass 1');
  const [ready,setReady] = useState(false);
  const draw = useRef<(time:number)=>void>(()=>{});

  useEffect(()=>{
    const root = figure.current!;
    const route = root.querySelector<SVGPathElement>('[data-return]')!;
    const head = root.querySelector<SVGGElement>('[data-head]')!;
    const rims = root.querySelectorAll('.lit-edge');
    const distance = route.getTotalLength?.() ?? 0;
    let previous = -1;
    let lastStep = 0, lastPhase = '';
    draw.current = t => {
      const frame = frameAt(t);
      const {x,y} = frame.arc < 0 ? {x:frame.x,y:yAt(frame.x)} : route.getPointAtLength(frame.arc*distance);
      head.setAttribute('transform',`translate(${x} ${y})`);
      // Fade through the gap between predictions, never across the diagram.
      const opacity = Math.max(0, Math.min(1,t-start, (period+start-t-1)/1.8));
      head.setAttribute('opacity',String(opacity));
      const current = frame.arc >= 0 || frame.phase==='Input' || frame.phase==='Output' ? -1 : 23-visit(frame.step).layer;
      if(previous!==current) {
        if(previous>=0) rims[previous].setAttribute('opacity','0');
        if(current>=0) rims[current].setAttribute('opacity','1');
        previous = current;
      }
      if(frame.step!==lastStep) setStep(lastStep=frame.step);
      if(frame.phase!==lastPhase) setPhase(lastPhase=frame.phase);
    };
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const preference = () => setRunning(!motion?.matches);
    if (motion?.matches) {
      clock.current = timeAt(11);
      draw.current(clock.current);
    }
    preference();
    motion?.addEventListener('change', preference);
    setReady(true);
    if (!window.IntersectionObserver) {
      setVisible(true);
      return ()=>motion?.removeEventListener('change',preference);
    }
    const observer = new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(root);
    return ()=>{
      observer.disconnect();
      motion?.removeEventListener('change',preference);
    };
  },[]);

  useEffect(()=>{
    if(!visible || !running) return;
    let id:number, last:number | undefined;
    const tick = (now:number)=>{
      const dt = last===undefined ? 0 : Math.min(60, now-last);
      last=now;
      clock.current = start + (clock.current-start+dt/interval)%period;
      draw.current(clock.current);
      id=requestAnimationFrame(tick);
    };
    id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[visible,running]);

  function seek(n:number){
    setRunning(false);
    clock.current=timeAt(n);
    draw.current(clock.current);
  }
  const info = visit(step);
  return <figure className="loop-figure" ref={figure} aria-label="One prediction through 24 layers">
    <Planes/>
    <figcaption>
      <span className="loop-summary">6 opening layers + 3 passes through 12 shared layers + 6 closing layers = 48 steps</span>
      <div className="loop-tools" hidden={!ready}>
        <button type="button" aria-label={running?'Pause loop':'Play loop'} onClick={()=>setRunning(!running)}>
          {running?<Pause size={15} fill="currentColor"/>:<Play size={15} fill="currentColor"/>}
        </button>
        <span className="loop-phase">{phase}</span>
        <input type="range" aria-label="Explore the 48 steps" aria-valuetext={`Step ${step} of 48, ${info.phase}, layer ${info.layer}`}
          min={1} max={48} value={step} onChange={e=>seek(+e.currentTarget.value)}
          onPointerDown={()=>setRunning(false)} onKeyDown={e=>{if(e.key!=='Tab') setRunning(false)}}/>
        <span className="loop-count">{String(step).padStart(2,'0')} / 48</span>
        <button type="button" aria-label="Restart loop" onClick={()=>{clock.current=start;draw.current(start);setRunning(true)}}>
          <RotateCcw size={16}/>
        </button>
      </div>
    </figcaption>
  </figure>;
}
