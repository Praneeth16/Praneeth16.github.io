import {render, fireEvent, screen} from '@testing-library/react';
import {test, expect, vi} from 'vitest';
import LoopFigure from '../components/looped/LoopFigure';
import {timeAt, frameAt, xAt, start, period} from '../components/looped/trajectory';
import {visit} from '../components/looped/visit';

test('all 48 stops coincide with the correct physical layer, with exactly two returns',()=>{
  for(let n=1;n<=48;n++){
    const frame=frameAt(timeAt(n));
    expect(frame.step).toBe(n);
    expect(frame.phase).toEqual(visit(n).phase);
    expect(frame.x).toBeCloseTo(xAt(visit(n).layer));
    if(n<48){
      const mid=frameAt((timeAt(n)+timeAt(n+1))/2);
      if(n===18 || n===30) expect(mid.arc).toBeCloseTo(.5);
      else expect(mid.arc).toBe(-1);
    }
  }
  expect(frameAt(start).phase).toBe('Input');
  expect(frameAt(start+period-.1).phase).toBe('Output');
});

test('readers can pause on a pass boundary, scrub back and restart',()=>{
  const {container}=render(<LoopFigure/>);
  expect(container.querySelectorAll('[data-layer]')).toHaveLength(24);
  const slider=screen.getByRole('slider',{name:'Explore the 48 steps'});
  for (const n of [18,19,30,31,48,1]){
    fireEvent.change(slider,{target:{value:n}});
    expect(slider.getAttribute('aria-valuetext')).toContain(visit(n).phase);
    const plane=container.querySelector('[data-layer="'+visit(n).layer+'"] .lit-edge');
    expect(plane?.getAttribute('opacity')).toBe('1');
  }
  expect(screen.getByRole('button',{name:'Play loop'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Restart loop'}));
  expect(screen.getByRole('button',{name:'Pause loop'})).toBeTruthy();
});

test('reduced motion opens on a still first pass with opt-in play',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener(){},removeEventListener(){}}));
  try {
    render(<LoopFigure/>);
    expect(screen.getByRole('button',{name:'Play loop'})).toBeTruthy();
    expect(screen.getByText('Pass 1')).toBeTruthy();
  } finally {vi.unstubAllGlobals()}
});
