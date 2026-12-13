import { axis, layers, turn, yAt } from './trajectory';

const marks = Array.from({length:9},(_,i)=>i-4);
const blue = '#153dcc';
const fire = '#ff541c';

export default function LayerArt(){
  return <svg className="layer-art" viewBox="0 0 640 414" fill="none" aria-hidden="true">
    <defs>
      <pattern id="lt-grid" patternUnits="userSpaceOnUse" width="14" height="14">
        <circle cx="12" cy="12" r=".85" fill="#9da9ba" opacity=".74"/>
      </pattern>
      <pattern id="lt-mesh" patternUnits="userSpaceOnUse" width="12" height="12">
        <path d="M12 0H0V12" stroke="#153dcc" strokeWidth="1" opacity=".57"/>
      </pattern>
      <linearGradient id="lt-face" x2=".88" y2="1">
        <stop stopColor="#e8f3ff"/><stop offset=".36" stopColor="#aec9ff"/>
        <stop offset=".64" stopColor="#769fff"/><stop offset="1" stopColor="#2852dd"/>
      </linearGradient>
      <linearGradient id="lt-edge" x2="0" y2="1">
        <stop stopColor="#729fff"/><stop offset=".33" stopColor="#194bf1"/><stop offset="1" stopColor="#082184"/>
      </linearGradient>
      <radialGradient id="lt-flare">
        <stop stopColor="#ff5e1c"/><stop offset=".32" stopColor="#ff7c2c" stopOpacity=".87"/>
        <stop offset="1" stopColor="#ff7432" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="lt-shadow">
        <stop stopColor="#244dd0" stopOpacity=".24"/><stop offset="1" stopColor="#527afb" stopOpacity="0"/>
      </radialGradient>
      <g id="lt-plane" strokeWidth="1.7" strokeLinejoin="round">
        <rect x="-89" y="-95" width="184" height="184" rx="7" fill="url(#lt-edge)" stroke={blue}/>
        <rect x="-94" y="-90" width="184" height="184" rx="7" fill="url(#lt-face)" stroke={blue}/>
        <rect x="-91" y="-87" width="178" height="178" rx="5" stroke="#f5ffff" strokeWidth="1.5"/>
        <rect x="-86" y="-82" width="168" height="168" fill="url(#lt-mesh)" stroke={blue} strokeWidth=".9"/>
        <path d="M-94 2H90M-2 -90V94" stroke={blue} strokeWidth=".9" strokeDasharray="4 5"/>
        <g stroke={blue} fill="#dceaff">
          {[-77,73].map(x=>[-73,77].map(y=><circle key={x+'-'+y} cx={x} cy={y} r="3"/>))}
          <circle r="48" fill="#aac6ff" fillOpacity=".7"/>
          <circle r="43" fill="none" strokeDasharray="1 4" strokeWidth="4"/>
          <circle r="36" fill="#f9faff"/><circle r="28" fill={blue}/>
          <circle r="20" fill="#ff6727" stroke="white" strokeWidth="2.5"/>
        </g>
        {marks.map(i=><path key={i} d={`M${i*11} -82v6 M${i*11} 86v-6`} stroke="white"/>)}
      </g>
      <g id="lt-small">
        <rect x="-40" y="-47" width="88" height="89" rx="4" fill={blue} stroke={blue}/>
        <rect x="-45" y="-43" width="88" height="89" rx="4" fill="#e3ecff" stroke={blue} strokeWidth="1.9"/>
        <rect x="-40" y="-38" width="78" height="79" fill="url(#lt-mesh)" stroke={blue}/>
        <circle r="21" fill="#f5f9ff" stroke={blue} strokeWidth="2"/>
        <circle r="14" fill={blue}/>
      </g>
    </defs>
    <rect x="6" y="6" width="628" height="402" fill="url(#lt-grid)"/>
    <path stroke="#738096" d="M12 18h12m-6-6v12M616 18h12m-6-6v12M12 396h12m-6-6v12M616 396h12m-6-6v12"/>
    <ellipse cx="330" cy="314" rx="220" ry="43" transform="rotate(-21.8 330 314)" fill="url(#lt-shadow)"/>
    <g stroke={blue} opacity=".6" strokeDasharray="4 5">
      <path d="M125 131L385 32M254 336L518 236"/>
    </g>
    {layers.map((x,i)=><g key={i} transform={`matrix(.64 .30 0 .87 ${x} ${yAt(x)})` } data-layer={i}>
      <use href={i<6||i>=18?'#lt-small':'#lt-plane'}/>
      <rect className="lit-edge" x={i<6||i>=18?-45:-94} y={i<6||i>=18?-43:-90} width={i<6||i>=18?88:184} height={i<6||i>=18?89:184} rx="5" stroke={fire} strokeWidth="5" opacity="0"/>
    </g>).reverse()}
    <g stroke={fire}>
      {marks.filter(i=>i!==0).map(i=><path key={i} opacity=".62" strokeWidth="1.05" d={turn(i)}/>)}
      <path d={turn()} data-return="" strokeWidth="3"/>
    </g>
    <path d="M0 0L18 8L0 16L4 8Z" transform="translate(385 324) rotate(159.2)" fill={fire} stroke="#fff6e7" strokeWidth="1.5"/>
    <path d={axis} stroke="#fff8ec" strokeWidth="9" opacity=".84"/>
    <path d={axis} stroke={fire} strokeWidth="4"/>
    {layers.map((x,i)=><circle key={i} cx={x} cy={yAt(x)} r={i<6||i>=18?3.2:5.2} fill={fire} stroke="#fff9e8" strokeWidth="1.6"/>)}
    <path d="M610 66l19 0-14 13 1-8Z" fill={fire}/>
    <g fontFamily="'DM Mono',monospace" fontSize="18" fill="#1b339b" letterSpacing=".7">
      <path d="M43 191h30l9 25M77 54h95l30 31M489 360h68l53-53V139" fill="none" stroke="#4560b3" strokeWidth="1.2"/>
      <text x="43" y="180">6 IN</text>
      <text x="77" y="43">12 SHARED</text>
      <text x="490" y="350">6 OUT</text>
    </g>
    <g data-head="" transform="translate(285.5 197.11)">
      <circle r="37" fill="url(#lt-flare)"/>
      <circle r="11" fill={fire} stroke="white" strokeWidth="3"/><circle r="4" fill="#fff7be"/>
    </g>
  </svg>;
}
