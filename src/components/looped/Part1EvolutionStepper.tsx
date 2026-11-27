import { useEffect, useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

type ModeKey = 'orig' | 'families' | 'ut' | 'albert';

interface ModeConfig {
  label: string;
  maxStep: number;
  displayTotal: number;
  eq: string;
  l1: string;
  l2: string;
  stored: number;
  visits: number;
  posterStep: number;
}

const MODES: Record<ModeKey, ModeConfig> = {
  orig: {
    label: 'Original (2017)',
    maxStep: 13,
    displayTotal: 12,
    eq: '12 = 6 Enc + 6 Dec',
    l1: 'Unique weights (12)',
    l2: 'Layer visits (12)',
    stored: 12,
    visits: 12,
    posterStep: 9,
  },
  families: {
    label: 'BERT vs GPT-2 vs T5',
    maxStep: 6,
    displayTotal: 5,
    eq: '3 attention masks',
    l1: 'Token position',
    l2: 'Attention sweep',
    stored: 5,
    visits: 5,
    posterStep: 4,
  },
  ut: {
    label: 'Universal (ACT)',
    maxStep: 7,
    displayTotal: 6,
    eq: '1 shared block, var depth',
    l1: 'Shared weights (1)',
    l2: 'Depth passes (6)',
    stored: 1,
    visits: 6,
    posterStep: 4,
  },
  albert: {
    label: 'ALBERT (12x reuse)',
    maxStep: 13,
    displayTotal: 12,
    eq: '12 visits from 1 layer',
    l1: 'Unique weights (1)',
    l2: 'Fixed visits (12)',
    stored: 1,
    visits: 12,
    posterStep: 8,
  },
};

const FAMILY_TOKENS = ['The', 'replica', 'lagged', 'behind', '[?]'];
const UT_TOKENS = [
  { txt: 'The', halt: 1 },
  { txt: 'database', halt: 3 },
  { txt: 'replica', halt: 5 },
  { txt: 'fell', halt: 2 },
  { txt: 'behind', halt: 4 },
  { txt: 'because', halt: 2 },
  { txt: 'primary', halt: 6 },
  { txt: 'node', halt: 4 },
];

export default function Part1EvolutionStepper() {
  const [mode, setMode] = useState<ModeKey>('orig');
  const [step, setStep] = useState<number>(MODES.orig.posterStep);
  const [playing, setPlaying] = useState<boolean>(false);

  const cfg = MODES[mode];

  useEffect(() => {
    if (!playing) return;
    const base = mode === 'families' || mode === 'ut' ? 850 : 500;
    const mult =
      step === cfg.displayTotal || step === cfg.maxStep
        ? 2.8
        : mode === 'orig' && step === 6
          ? 2.2
          : 1;
    const id = window.setTimeout(() => {
      setStep((prev) => (prev >= cfg.maxStep ? 0 : prev + 1));
    }, Math.round(base * mult));
    return () => window.clearTimeout(id);
  }, [playing, step, mode, cfg.displayTotal, cfg.maxStep]);

  const handleModeChange = (next: string | null) => {
    if (!next || !(next in MODES)) return;
    const key = next as ModeKey;
    setMode(key);
    setPlaying(false);
    setStep(MODES[key].posterStep);
  };

  const shown = Math.min(step, cfg.displayTotal);

  let phaseTitle = '';
  let phaseSub = '';
  let insightLead = '';
  let insightStat = '';

  if (mode === 'orig') {
    if (step === 0) {
      phaseTitle = 'Source tokens enter the 6-layer encoder stack';
      phaseSub = 'Every encoder layer attends bidirectionally across all input tokens.';
    } else if (step <= 6) {
      phaseTitle = `Encoder layer ${step} of 6: bidirectional self-attention and MLP`;
      phaseSub = `Unique weight set E${step} builds contextual source representations.`;
    } else if (step <= 12) {
      phaseTitle = `Decoder layer ${step - 6} of 6: causal self-attention plus cross-attention`;
      phaseSub = `Unique weight set D${step - 6} reads encoder Keys and Values while masking future tokens.`;
    } else {
      phaseTitle = 'Target token emitted, outer autoregressive loop repeats';
      phaseSub = 'Original design assumption: deeper thinking required stacking more unique weight layers.';
    }
    insightLead =
      'Vaswani et al. (2017) proved self-attention could replace RNNs, while coupling reasoning depth directly to unique parameter count.';
    insightStat = '12 unique layers, 0 depth loops';
  } else if (mode === 'families') {
    const pos = Math.min(Math.max(step, 1), 5);
    if (step === 0) {
      phaseTitle = 'Same five tokens, three distinct attention masks';
      phaseSub = 'Scrub across token positions 1 to 5 to see what each family can attend to.';
    } else if (step <= 5) {
      phaseTitle = `Token ${pos} ("${FAMILY_TOKENS[pos - 1]}"): comparing visibility across families`;
      phaseSub =
        'BERT sees all tokens, GPT-2 sees only earlier tokens, and T5 bridges a bidirectional encoder to a causal decoder.';
    } else {
      phaseTitle = 'Decoder-only GPT-2 became the direct ancestor of modern looped LLMs';
      phaseSub = 'A single causal stack enables KV caching and clean depth looping over hidden states.';
    }
    insightLead =
      'BERT hosted early weight sharing (ALBERT), while GPT-2 provided the uniform causal backbone for Huginn, Ouro, and Inkling 2 Mini.';
    insightStat = 'Causal KV cache compatible';
  } else if (mode === 'ut') {
    const pass = Math.min(step, 6);
    if (step === 0) {
      phaseTitle = 'Universal Transformer: one shared block with Adaptive Computation Time';
      phaseSub = 'Each token independently decides when to halt based on a learned halting score.';
    } else if (step <= 6) {
      const stillRunning = UT_TOKENS.filter((t) => t.halt >= pass).length;
      phaseTitle = `Recurrent pass ${pass} of 6: ${stillRunning} of 8 tokens still computing`;
      phaseSub = 'Easy function words halt early while harder semantic tokens keep iterating.';
    } else {
      phaseTitle = 'All tokens halted with variable compute per token';
      phaseSub = 'Uneven per-token halting complicates GPU batching in high-throughput serving.';
    }
    insightLead =
      'Dehghani et al. (2018) proved depth recurrence works, while production engines prefer fixed pass counts to keep GPU batches aligned.';
    insightStat = '1 shared block, dynamic halting';
  } else {
    const pass = Math.min(step, 12);
    if (step === 0) {
      phaseTitle = 'ALBERT: 12 logical layers powered by one shared Transformer block';
      phaseSub = 'Lan et al. (2019) paired cross-layer weight sharing with factorized embeddings.';
    } else if (step <= 12) {
      phaseTitle = `Fixed pass ${pass} of 12: executing shared weights W_shared again`;
      phaseSub = `Stored weights remain constant while hidden state h${pass - 1} transitions to h${pass}.`;
    } else {
      phaseTitle = 'All 12 passes complete: 12x fewer layer weights, identical compute';
      phaseSub = 'ALBERT established the core systems rule: weight sharing saves VRAM, not FLOPs.';
    }
    insightLead =
      'Sharing every layer constrains input and output specialization, which is why modern looped LLMs keep an unshared prelude and coda.';
    insightStat = '12x less layer VRAM, 1x FLOPs';
  }

  return (
    <section className="ls-stage ls-wide" aria-label="Interactive Transformer evolution stepper">
      <div className="ls-stage-header">
        <SegmentedControl
          aria-label="Select architecture stage"
          value={mode}
          onValueChange={handleModeChange}
          className="ls-seg-group"
        >
          {(Object.keys(MODES) as ModeKey[]).map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {MODES[key].label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <div className="ls-stage-controls">
          <button
            type="button"
            className="ls-play-btn"
            onClick={() => {
              if (!playing && step >= cfg.maxStep) setStep(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause sweep' : 'Play sweep'}
          </button>
          <label className="ls-scrubber-label">
            <span>Step</span>
            <input
              type="range"
              min={0}
              max={cfg.maxStep}
              value={step}
              aria-label="Scrub architecture step"
              onChange={(e) => {
                setPlaying(false);
                setStep(Number(e.target.value));
              }}
            />
          </label>
        </div>
      </div>

      <div className="ls-stage-narrative">
        <p className="ls-stage-title">{phaseTitle}</p>
        <p className="ls-stage-sub">{phaseSub}</p>
      </div>

      <div className="ls-stage-canvas">
        {mode === 'orig' && <OriginalSvg step={step} />}
        {mode === 'families' && <FamiliesSvg step={step} />}
        {mode === 'ut' && <UniversalSvg step={step} />}
        {mode === 'albert' && <AlbertSvg step={step} />}

        <div className="ls-telemetry">
          <div>
            <div className="ls-bar-row">
              <span className="ls-bar-label">{cfg.l1}</span>
              <div className="ls-strip">
                {Array.from({ length: cfg.stored }, (_, idx) => {
                  const i = idx + 1;
                  let cls = 'ls-cell stored';
                  if (mode === 'orig' && step === i) cls = 'ls-cell active';
                  if ((mode === 'ut' || mode === 'albert') && step > 0 && step <= cfg.displayTotal)
                    cls = 'ls-cell active';
                  if (mode === 'families' && shown === i) cls = 'ls-cell active';
                  return <div key={i} className={cls} />;
                })}
              </div>
            </div>
            <div className="ls-bar-row">
              <span className="ls-bar-label">{cfg.l2}</span>
              <div className="ls-strip">
                {Array.from({ length: cfg.visits }, (_, idx) => {
                  const i = idx + 1;
                  let cls = 'ls-cell';
                  if (i <= shown) {
                    if (mode === 'orig') cls += i <= 6 ? ' done-deep' : ' done-good';
                    else if (mode === 'families') cls += ' done-cobalt';
                    else if (mode === 'ut') cls += ' done-good';
                    else cls += ' done-warn';
                  }
                  if (i === shown && shown > 0 && step <= cfg.displayTotal) cls += ' active';
                  return <div key={i} className={cls} />;
                })}
              </div>
            </div>
          </div>

          <div className="ls-counter-col">
            <div className="ls-eq-text">{cfg.eq}</div>
            <div className="ls-counter-val">
              {shown} / {cfg.displayTotal}
            </div>
          </div>
        </div>

        <div className="ls-insight-line">
          <span>
            <strong>Takeaway:</strong> {insightLead}
          </span>
          <span className="ls-insight-stat">{insightStat}</span>
        </div>
      </div>
    </section>
  );
}

function OriginalSvg({ step }: { step: number }) {
  const encDone = Math.min(step, 6);
  const decDone = Math.max(0, Math.min(step - 6, 6));
  const bridgeActive = step >= 6 && step <= 12;
  const emitted = step >= 12;

  return (
    <svg viewBox="0 0 980 330" role="img" aria-label="Original 2017 6-layer encoder and 6-layer decoder diagram">
      <defs>
        <marker id="p1-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#2E3744" />
        </marker>
        <marker id="p1-good" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#137333" />
        </marker>
      </defs>

      <rect x="20" y="128" width="110" height="68" rx="6" fill="#FFFFFF" stroke="#0E131A" strokeWidth="1.5" />
      <text x="75" y="156" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13.5" fontWeight="700" fill="#0E131A">
        Source text
      </text>
      <text x="75" y="176" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="12" fill="#4E5969">
        all tokens
      </text>
      <line x1="130" y1="162" x2="168" y2="162" stroke="#2E3744" strokeWidth="1.8" markerEnd="url(#p1-arr)" />

      <rect
        x="172"
        y="64"
        width="246"
        height="194"
        rx="8"
        fill={step >= 1 && step <= 6 ? '#EBF2FC' : '#FFFFFF'}
        stroke={step >= 1 && step <= 6 ? '#174EA6' : '#CBD5E1'}
        strokeWidth={step >= 1 && step <= 6 ? 2 : 1.4}
      />
      <text x="295" y="90" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14" fontWeight="700" fill="#174EA6">
        Encoder (6 distinct layers)
      </text>
      <text x="295" y="244" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12.5" fill="#4E5969">
        Bidirectional self-attention
      </text>
      {[1, 2, 3, 4, 5, 6].map((i) => {
        const bx = 190 + (i - 1) * 36;
        const fill = step === i ? '#174EA6' : i <= encDone ? '#93B6E8' : '#D8DFEA';
        return (
          <g key={i}>
            <rect
              x={bx}
              y="108"
              width="24"
              height="108"
              rx="3"
              fill={fill}
              stroke={step === i ? '#0E131A' : 'none'}
              strokeWidth="1.6"
            />
            <text x={bx + 12} y="230" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11" fill="#4E5969">
              E{i}
            </text>
          </g>
        );
      })}

      <path
        d="M 418 162 L 542 162"
        fill="none"
        stroke={bridgeActive ? '#137333' : '#94A3B8'}
        strokeWidth={bridgeActive ? 2.4 : 1.6}
        strokeDasharray={bridgeActive ? '6 4' : undefined}
        markerEnd="url(#p1-good)"
      />
      <rect
        x="434"
        y="118"
        width="94"
        height="30"
        rx="4"
        fill={bridgeActive ? '#E8F5EC' : '#FFFFFF'}
        stroke={bridgeActive ? '#137333' : '#CBD5E1'}
      />
      <text
        x="481"
        y="138"
        textAnchor="middle"
        fontFamily="Inclusive Sans, sans-serif"
        fontSize="12.5"
        fontWeight="600"
        fill={bridgeActive ? '#137333' : '#4E5969'}
      >
        Cross-attn
      </text>
      <text x="481" y="182" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11.5" fill="#4E5969">
        Encoder K, V
      </text>

      <rect
        x="546"
        y="64"
        width="246"
        height="194"
        rx="8"
        fill={step >= 7 && step <= 12 ? '#E8F5EC' : '#FFFFFF'}
        stroke={step >= 7 && step <= 12 ? '#137333' : '#CBD5E1'}
        strokeWidth={step >= 7 && step <= 12 ? 2 : 1.4}
      />
      <text x="669" y="90" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14" fontWeight="700" fill="#137333">
        Decoder (6 distinct layers)
      </text>
      <text x="669" y="244" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12.5" fill="#4E5969">
        Masked causal plus cross-attention
      </text>
      {[1, 2, 3, 4, 5, 6].map((i) => {
        const bx = 564 + (i - 1) * 36;
        const fill = step - 6 === i ? '#137333' : i <= decDone ? '#8BD1A1' : '#D8DFEA';
        return (
          <g key={i}>
            <rect
              x={bx}
              y="108"
              width="24"
              height="108"
              rx="3"
              fill={fill}
              stroke={step - 6 === i ? '#0E131A' : 'none'}
              strokeWidth="1.6"
            />
            <text x={bx + 12} y="230" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11" fill="#4E5969">
              D{i}
            </text>
          </g>
        );
      })}

      <line x1="792" y1="162" x2="834" y2="162" stroke={emitted ? '#137333' : '#94A3B8'} strokeWidth="1.8" markerEnd="url(#p1-arr)" />
      <rect
        x="838"
        y="128"
        width="122"
        height="68"
        rx="6"
        fill={emitted ? '#E8F5EC' : '#FFFFFF'}
        stroke={emitted ? '#137333' : '#CBD5E1'}
        strokeWidth={emitted ? 2 : 1.4}
      />
      <text
        x="899"
        y="156"
        textAnchor="middle"
        fontFamily="Inclusive Sans, sans-serif"
        fontSize="13.5"
        fontWeight="700"
        fill={emitted ? '#137333' : '#4E5969'}
      >
        {emitted ? 'Next token' : 'Waiting...'}
      </text>
      <text x="899" y="176" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11.5" fill="#4E5969">
        softmax logits
      </text>

      <text x="490" y="302" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13" fontWeight="500" fill="#2E3744">
        Every layer owns unique weights (E1 to E6, D1 to D6) with zero weight reuse across depth.
      </text>
    </svg>
  );
}

function FamiliesSvg({ step }: { step: number }) {
  const pos = Math.min(Math.max(step, 1), 5);
  const cols = [
    {
      title: 'Encoder-only (BERT)',
      sub: 'Bidirectional attention',
      x: 16,
      col: '#5B46A8',
      soft: '#EEEAF9',
      mode: 'bert' as const,
      tag: 'Hosted ALBERT weight sharing',
    },
    {
      title: 'Decoder-only (GPT-2)',
      sub: 'Causal left-to-right',
      x: 340,
      col: '#174EA6',
      soft: '#EBF2FC',
      mode: 'gpt' as const,
      tag: 'Direct looped-LLM ancestor',
    },
    {
      title: 'Encoder-decoder (T5)',
      sub: 'Bidirectional enc + causal dec',
      x: 664,
      col: '#137333',
      soft: '#E8F5EC',
      mode: 't5' as const,
      tag: 'Parallel sequence-to-sequence branch',
    },
  ];

  return (
    <svg viewBox="0 0 980 330" role="img" aria-label="Attention masks comparing BERT, GPT-2, and T5">
      {cols.map((c) => {
        const gx = c.x + 62;
        const gy = 86;
        const cell = 36;
        return (
          <g key={c.mode}>
            <rect
              x={c.x}
              y="18"
              width="300"
              height="298"
              rx="6"
              fill="#FFFFFF"
              stroke={c.mode === 'gpt' ? c.col : '#CBD5E1'}
              strokeWidth={c.mode === 'gpt' ? 2 : 1.3}
            />
            <text x={c.x + 150} y="44" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14.5" fontWeight="700" fill={c.col}>
              {c.title}
            </text>
            <text x={c.x + 150} y="63" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12.5" fill="#4E5969">
              {c.sub}
            </text>

            {FAMILY_TOKENS.map((t, idx) => (
              <g key={idx}>
                <text x={gx + idx * cell + 18} y={gy - 6} textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="10.5" fill="#4E5969">
                  {t.slice(0, 4)}
                </text>
                <text
                  x={gx - 6}
                  y={gy + idx * cell + 22}
                  textAnchor="end"
                  fontFamily="DM Mono, monospace"
                  fontSize="10.5"
                  fontWeight={idx + 1 === pos && step > 0 ? 700 : 400}
                  fill={idx + 1 === pos && step > 0 ? c.col : '#4E5969'}
                >
                  {t.slice(0, 4)}
                </text>
              </g>
            ))}

            {[0, 1, 2, 3, 4].map((r) =>
              [0, 1, 2, 3, 4].map((k) => {
                const allowed =
                  c.mode === 'bert'
                    ? true
                    : c.mode === 'gpt'
                      ? k <= r
                      : (r < 3 && k < 3) || (r >= 3 && (k < 3 || k <= r));
                const activeRow = step > 0 && r + 1 === pos;
                const fill = allowed ? (activeRow ? c.col : c.soft) : '#F2F4F7';
                return (
                  <rect
                    key={`${r}-${k}`}
                    x={gx + k * cell}
                    y={gy + r * cell}
                    width={cell - 3}
                    height={cell - 3}
                    rx="3"
                    fill={fill}
                    stroke={activeRow && allowed ? '#0E131A' : '#DDE3EC'}
                    strokeWidth={activeRow && allowed ? 1.4 : 1}
                  />
                );
              }),
            )}

            <text x={c.x + 150} y="296" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12.5" fontWeight="600" fill={c.col}>
              {c.tag}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function UniversalSvg({ step }: { step: number }) {
  const pass = Math.min(step, 6);
  return (
    <svg viewBox="0 0 980 330" role="img" aria-label="Universal Transformer per-token adaptive halting diagram">
      <rect x="24" y="18" width="932" height="50" rx="6" fill="#E8F5EC" stroke="#137333" strokeWidth="1.5" />
      <text x="490" y="48" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14" fontWeight="700" fill="#137333">
        1 shared transition block (self-attention + transition MLP), reused across passes 1 to 6
      </text>

      {UT_TOKENS.map((t, idx) => {
        const cx = 74 + idx * 114;
        const doneAt = Math.min(pass, t.halt);
        const halted = pass > t.halt || step > 6;
        const activeNow = pass > 0 && pass <= t.halt && step <= 6;
        return (
          <g key={t.txt}>
            <rect
              x={cx - 44}
              y="84"
              width="88"
              height="32"
              rx="4"
              fill={halted ? '#F2F4F7' : activeNow ? '#E8F5EC' : '#FFFFFF'}
              stroke={activeNow ? '#137333' : '#CBD5E1'}
              strokeWidth={activeNow ? 2 : 1.3}
            />
            <text x={cx} y="105" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="12" fontWeight="600" fill="#0E131A">
              {t.txt}
            </text>

            {[1, 2, 3, 4, 5, 6].map((p) => {
              const py = 128 + (p - 1) * 27;
              let fill = '#F2F4F7';
              let stroke = '#DDE3EC';
              let txt = '';
              if (p <= t.halt && p <= pass) {
                const isNow = p === pass && step <= 6;
                fill = isNow ? '#137333' : '#B7E1C4';
                stroke = isNow ? '#0E131A' : '#137333';
                txt = p === t.halt ? 'HALT' : `p${p}`;
              } else if (p > t.halt) {
                fill = '#FFFFFF';
              }
              return (
                <g key={p}>
                  <rect x={cx - 34} y={py} width="68" height="22" rx="3" fill={fill} stroke={stroke} strokeWidth="1.2" />
                  {txt && (
                    <text
                      x={cx}
                      y={py + 15}
                      textAnchor="middle"
                      fontFamily="DM Mono, monospace"
                      fontSize="11"
                      fontWeight="600"
                      fill={p === pass && step <= 6 ? '#FFFFFF' : '#0E131A'}
                    >
                      {txt}
                    </text>
                  )}
                </g>
              );
            })}

            <text x={cx} y="312" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11.5" fontWeight="600" fill={halted ? '#137333' : '#4E5969'}>
              {doneAt}/{t.halt} passes
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function AlbertSvg({ step }: { step: number }) {
  const pass = Math.min(step, 12);
  return (
    <svg viewBox="0 0 980 330" role="img" aria-label="ALBERT 12-pass cross-layer weight sharing diagram">
      <defs>
        <marker id="p1-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A5B13" />
        </marker>
      </defs>

      <rect x="24" y="56" width="250" height="202" rx="8" fill="#FEF4E6" stroke="#9A5B13" strokeWidth="2" />
      <text x="149" y="88" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14.5" fontWeight="700" fill="#9A5B13">
        1 shared layer (W_shared)
      </text>
      <rect x="44" y="108" width="210" height="44" rx="5" fill="#FFFFFF" stroke="#9A5B13" />
      <text x="149" y="135" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13.5" fontWeight="600" fill="#0E131A">
        Shared self-attention
      </text>
      <rect x="44" y="164" width="210" height="44" rx="5" fill="#FFFFFF" stroke="#9A5B13" />
      <text x="149" y="191" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13.5" fontWeight="600" fill="#0E131A">
        Shared feed-forward MLP
      </text>
      <text x="149" y="238" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="12" fontWeight="600" fill="#9A5B13">
        Stored once in VRAM
      </text>

      <line x1="274" y1="158" x2="340" y2="158" stroke="#9A5B13" strokeWidth="2.2" strokeDasharray="6 4" markerEnd="url(#p1-warn)" />
      <text x="307" y="144" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12" fontWeight="600" fill="#9A5B13">
        Reused
      </text>
      <text x="307" y="178" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="12" fontWeight="600" fill="#9A5B13">
        12x
      </text>

      <rect x="346" y="56" width="610" height="202" rx="8" fill="#FFFFFF" stroke={pass > 0 ? '#174EA6' : '#CBD5E1'} strokeWidth="1.6" />
      <text x="651" y="86" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="14.5" fontWeight="700" fill="#174EA6">
        Unrolled forward pass (12 sequential executions)
      </text>

      {Array.from({ length: 12 }, (_, idx) => {
        const i = idx + 1;
        const bx = 370 + idx * 47;
        const isCurrent = pass === i && step <= 12;
        const fill = isCurrent ? '#174EA6' : i <= pass ? '#93B6E8' : '#E2E8F0';
        return (
          <g key={i}>
            <rect
              x={bx}
              y="106"
              width="34"
              height="112"
              rx="4"
              fill={fill}
              stroke={isCurrent ? '#0E131A' : 'none'}
              strokeWidth="1.6"
            />
            <text
              x={bx + 17}
              y="238"
              textAnchor="middle"
              fontFamily="DM Mono, monospace"
              fontSize="11.5"
              fontWeight="600"
              fill={i <= pass ? '#174EA6' : '#4E5969'}
            >
              L{i}
            </text>
          </g>
        );
      })}

      <text x="490" y="302" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13" fontWeight="500" fill="#2E3744">
        ALBERT cuts layer weights 12x while executing all 12 sequential passes (identical FLOPs per token).
      </text>
    </svg>
  );
}
