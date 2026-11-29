import { useEffect, useState } from 'react';

type PhaseKey = 'prelude' | 'pass1' | 'pass2' | 'pass3' | 'coda';
type PartKey =
  | 'embedding'
  | 'prelude'
  | 'gate'
  | 'attention'
  | 'ffn'
  | 'residual'
  | 'coda'
  | 'softmax';

const PHASES: { key: PhaseKey; label: string; summary: string }[] = [
  {
    key: 'prelude',
    label: 'prelude',
    summary: 'Layers 0 to 5 run once to translate raw tokens into internal representations.',
  },
  {
    key: 'pass1',
    label: 'pass 1',
    summary: 'Middle 12 layers run their first pass directly from the prelude state.',
  },
  {
    key: 'pass2',
    label: 'pass 2',
    summary: 'Gate g merges prelude output with pass 1 messages into the same shared weights.',
  },
  {
    key: 'pass3',
    label: 'pass 3',
    summary: 'Third pass refines serial reasoning across the 12 core layers and cleans up d_2027.',
  },
  {
    key: 'coda',
    label: 'coda',
    summary: 'Layers 18 to 23 run once to project the refined state into next-token probabilities.',
  },
];

const PART_DETAILS: Record<
  PartKey,
  { title: string; weights: string; state: string; detail: string }
> = {
  embedding: {
    title: 'Token embedding',
    weights: 'Unique lookup table (runs once)',
    state: 'Initial vector x0 per token',
    detail:
      'Maps each input token ID into a dense vector of width d_model (2,304 in Inkling 2 Mini) before any layer runs.',
  },
  prelude: {
    title: 'Prelude (layers 0 to 5)',
    weights: 'Unique weights, executed 1x',
    state: 'Saved as fixed anchor for all 3 passes',
    detail:
      'Translates raw tokens into the model internal working space. Every loop pass restarts from this anchor so the original prompt never drifts.',
  },
  gate: {
    title: 'Cross-pass gate g (rank-64)',
    weights: 'Learned low-rank forget and gain matrices',
    state: 'Merges prelude anchor x with prior-pass message m',
    detail:
      'Starts closed during early pretraining so the model behaves like a normal stack, then learns how much of the previous pass message to let in.',
  },
  attention: {
    title: 'Masked multi-head self-attention',
    weights: 'Shared across all K passes',
    state: 'Writes isolated per-pass KV[layer, pass] cache',
    detail:
      'Pulls context from earlier tokens. Even though the Q, K, V projection weights stay identical, the evolving hidden state shifts attention focus every pass.',
  },
  ffn: {
    title: 'Feed-forward / Sparse MoE',
    weights: 'Shared top-8 of 128 NVFP4 experts',
    state: 'Router can pick different experts on each pass',
    detail:
      'Transforms each token independently. In Inkling 2 Mini, each pass adds 1.0B effective active parameters without storing extra layers on disk.',
  },
  residual: {
    title: 'Residual add and Block Attention Residuals',
    weights: '104 learned reader vectors across blocks',
    state: 'Accumulates refined updates without erasing context',
    detail:
      'Instead of one flat residual highway, Inkling 2 Mini resets per 6-layer block and lets later sublayers read weighted mixes of earlier blocks and prior loops.',
  },
  coda: {
    title: 'Coda (layers 18 to 23)',
    weights: 'Unique weights (L20 to L23 in MXFP8), executed 1x',
    state: 'Decodes final loop state into vocabulary space',
    detail:
      'Specializes in translating refined latent reasoning back toward token predictions. Goodfire showed running the coda on early loops decodes intermediate thoughts cleanly.',
  },
  softmax: {
    title: 'Linear head and Softmax',
    weights: 'BF16/FP32 unembedding projection',
    state: 'Next-token probability distribution',
    detail:
      'Converts the final hidden state into logits over the vocabulary, sampling one token before the outer autoregressive loop repeats.',
  },
};

export default function InteractiveLoopPlate() {
  const [phaseIdx, setPhaseIdx] = useState<number>(2);
  const [playing, setPlaying] = useState<boolean>(true);
  const [selected, setSelected] = useState<PartKey>('gate');

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % PHASES.length);
    }, 1500);
    return () => window.clearInterval(id);
  }, [playing]);

  const phase = PHASES[phaseIdx].key;
  const inPrelude = phase === 'prelude';
  const inLoop = phase === 'pass1' || phase === 'pass2' || phase === 'pass3';
  const inReturn = phase === 'pass2' || phase === 'pass3';
  const inCoda = phase === 'coda';
  const detail = PART_DETAILS[selected];

  const isSelected = (k: PartKey) => selected === k;

  return (
    <figure className="mono-loop-plate" aria-label="Interactive bottom-to-top Loop Transformer diagram">
      <div className="mono-plate-grid">
        <div className="mono-dot-canvas">
          <div className="mono-canvas-top">
            <span className="mono-canvas-hint">Read bottom to top. Click any block to inspect.</span>
            <button
              type="button"
              className="mono-pause-btn"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause loop animation' : 'Play loop animation'}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>

          <svg
            viewBox="0 0 460 590"
            className="mono-loop-svg"
            role="img"
            aria-label="Animated bottom-to-top Loop Transformer schematic from Input tokens through Prelude, Gate g, N-layer Loop Core repeated K times, Coda, to Output probabilities"
          >
            <defs>
              <marker id="ka-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2A313C" />
              </marker>
              <marker id="ka-arr-hi" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#C44522" />
              </marker>
              <marker id="ka-arr-gate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A5B13" />
              </marker>
            </defs>

            {/* Output probabilities */}
            <text x="195" y="22" textAnchor="middle" className="ka-italic-lbl">
              Output probabilities
            </text>
            <line x1="195" y1="54" x2="195" y2="32" stroke={inCoda ? '#C44522' : '#2A313C'} strokeWidth="1.5" markerEnd={inCoda ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />

            {/* Softmax */}
            <g className="ka-click" onClick={() => setSelected('softmax')} role="button" tabIndex={0} aria-label="Inspect Softmax">
              <rect
                x="125"
                y="54"
                width="140"
                height="30"
                rx="6"
                fill="#DFF2E4"
                stroke={isSelected('softmax') ? '#C44522' : inCoda ? '#137333' : '#7BA88A'}
                strokeWidth={isSelected('softmax') || inCoda ? 2 : 1.2}
              />
              <text x="195" y="73" textAnchor="middle" className="ka-node-txt">Softmax</text>
            </g>
            <line x1="195" y1="100" x2="195" y2="85" stroke={inCoda ? '#C44522' : '#2A313C'} strokeWidth="1.4" markerEnd={inCoda ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />

            {/* Linear */}
            <g className="ka-click" onClick={() => setSelected('softmax')} role="button" tabIndex={0} aria-label="Inspect Linear head">
              <rect
                x="125"
                y="100"
                width="140"
                height="28"
                rx="6"
                fill="#FFFFFF"
                stroke={isSelected('softmax') ? '#C44522' : '#9AA4B2'}
                strokeWidth={isSelected('softmax') ? 2 : 1.2}
              />
              <text x="195" y="118" textAnchor="middle" className="ka-node-txt">Linear</text>
            </g>
            <line x1="195" y1="144" x2="195" y2="129" stroke={inCoda ? '#C44522' : '#2A313C'} strokeWidth="1.4" markerEnd={inCoda ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />

            {/* Top RMSNorm */}
            <g className="ka-click" onClick={() => setSelected('coda')} role="button" tabIndex={0} aria-label="Inspect final RMSNorm">
              <rect
                x="125"
                y="144"
                width="140"
                height="28"
                rx="6"
                fill="#FBF1D4"
                stroke={inCoda ? '#9A5B13' : '#C9B37A'}
                strokeWidth={inCoda ? 1.8 : 1.2}
              />
              <text x="195" y="162" textAnchor="middle" className="ka-node-txt">RMSNorm</text>
            </g>
            <line x1="195" y1="190" x2="195" y2="173" stroke={inCoda ? '#C44522' : '#2A313C'} strokeWidth="1.4" markerEnd={inCoda ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />

            {/* Coda */}
            <g className="ka-click" onClick={() => setSelected('coda')} role="button" tabIndex={0} aria-label="Inspect Coda">
              <rect
                x="105"
                y="190"
                width="180"
                height="46"
                rx="8"
                fill={inCoda ? '#EBF2FC' : '#F3F5F8'}
                stroke={isSelected('coda') || inCoda ? '#C44522' : '#64748B'}
                strokeWidth={isSelected('coda') || inCoda ? 2 : 1.4}
              />
              <text x="195" y="211" textAnchor="middle" className="ka-node-bold">Coda</text>
              <text x="195" y="227" textAnchor="middle" className="ka-node-sub">layers 18 to 23, run once</text>
            </g>

            {/* Arrow from Loop Core up to Coda */}
            <line x1="195" y1="264" x2="195" y2="238" stroke={inCoda ? '#C44522' : '#2A313C'} strokeWidth="1.6" markerEnd={inCoda ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />

            {/* Repeat K times dashed loop-back path */}
            <path
              d="M 195 250 L 352 250 L 352 468 L 214 468"
              fill="none"
              stroke={inReturn ? '#9A5B13' : '#9AA4B2'}
              strokeWidth={inReturn ? 2.1 : 1.3}
              strokeDasharray="5 5"
              className={inReturn && playing ? 'ka-dash-live' : undefined}
              markerEnd={inReturn ? 'url(#ka-arr-gate)' : 'url(#ka-arr)'}
            />
            <text x="366" y="352" className="ka-repeat-lbl" fill={inReturn ? '#9A5B13' : '#5E6877'}>
              repeat
            </text>
            <text x="366" y="368" className="ka-repeat-lbl" fill={inReturn ? '#9A5B13' : '#5E6877'}>
              K = 3 times
            </text>

            {/* Shared Loop Core outer enclosure */}
            <rect
              x="92"
              y="264"
              width="206"
              height="182"
              rx="10"
              fill={inLoop ? '#F4F8FF' : '#F8F9FA'}
              stroke={inLoop ? '#C44522' : '#7C8797'}
              strokeWidth={inLoop ? 2 : 1.4}
            />
            <text x="72" y="360" textAnchor="end" className="ka-nx-lbl" fill={inLoop ? '#C44522' : '#2A313C'}>
              N = 12
            </text>

            {/* Residual skip paths inside Loop Core */}
            <path d="M 195 344 L 106 344 L 106 286 L 123 286" fill="none" stroke="#475569" strokeWidth="1.2" markerEnd="url(#ka-arr)" />
            <path d="M 195 434 L 106 434 L 106 362 L 123 362" fill="none" stroke="#475569" strokeWidth="1.2" markerEnd="url(#ka-arr)" />

            {/* Top Add */}
            <g className="ka-click" onClick={() => setSelected('residual')} role="button" tabIndex={0} aria-label="Inspect Add residual">
              <rect
                x="125"
                y="273"
                width="140"
                height="24"
                rx="5"
                fill="#FBF1D4"
                stroke={isSelected('residual') ? '#C44522' : '#C9B37A'}
                strokeWidth={isSelected('residual') ? 2 : 1.1}
              />
              <text x="195" y="289" textAnchor="middle" className="ka-node-txt">Add</text>
            </g>
            <line x1="195" y1="305" x2="195" y2="298" stroke="#2A313C" strokeWidth="1.3" markerEnd="url(#ka-arr)" />

            {/* Feed-forward / MoE */}
            <g className="ka-click" onClick={() => setSelected('ffn')} role="button" tabIndex={0} aria-label="Inspect Feed-forward MoE">
              <rect
                x="125"
                y="305"
                width="140"
                height="28"
                rx="5"
                fill="#DBEAFE"
                stroke={isSelected('ffn') ? '#C44522' : '#7CA7DB'}
                strokeWidth={isSelected('ffn') ? 2 : 1.2}
              />
              <text x="195" y="323" textAnchor="middle" className="ka-node-txt">Feed-forward / MoE</text>
            </g>
            <line x1="195" y1="341" x2="195" y2="334" stroke="#2A313C" strokeWidth="1.3" markerEnd="url(#ka-arr)" />

            {/* Lower Add */}
            <g className="ka-click" onClick={() => setSelected('residual')} role="button" tabIndex={0} aria-label="Inspect Attention Add">
              <rect
                x="125"
                y="350"
                width="140"
                height="24"
                rx="5"
                fill="#FBF1D4"
                stroke={isSelected('residual') ? '#C44522' : '#C9B37A'}
                strokeWidth={isSelected('residual') ? 2 : 1.1}
              />
              <text x="195" y="366" textAnchor="middle" className="ka-node-txt">Add</text>
            </g>
            <line x1="195" y1="382" x2="195" y2="375" stroke="#2A313C" strokeWidth="1.3" markerEnd="url(#ka-arr)" />

            {/* Self-attention */}
            <g className="ka-click" onClick={() => setSelected('attention')} role="button" tabIndex={0} aria-label="Inspect Self-attention">
              <rect
                x="125"
                y="382"
                width="140"
                height="28"
                rx="5"
                fill="#FCE7E7"
                stroke={isSelected('attention') ? '#C44522' : '#D49494'}
                strokeWidth={isSelected('attention') ? 2 : 1.2}
              />
              <text x="195" y="400" textAnchor="middle" className="ka-node-txt">Self-attention</text>
            </g>
            <line x1="195" y1="418" x2="195" y2="411" stroke="#2A313C" strokeWidth="1.3" markerEnd="url(#ka-arr)" />

            {/* Core RMSNorm */}
            <g className="ka-click" onClick={() => setSelected('attention')} role="button" tabIndex={0} aria-label="Inspect Core RMSNorm">
              <rect x="125" y="418" width="140" height="22" rx="5" fill="#FBF1D4" stroke="#C9B37A" strokeWidth="1.1" />
              <text x="195" y="433" textAnchor="middle" className="ka-node-txt">RMSNorm</text>
            </g>

            {/* Gate g */}
            <line x1="195" y1="454" x2="195" y2="447" stroke={inLoop ? '#C44522' : '#2A313C'} strokeWidth="1.5" markerEnd={inLoop ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />
            <g className="ka-click" onClick={() => setSelected('gate')} role="button" tabIndex={0} aria-label="Inspect Gate g">
              <circle
                cx="195"
                cy="468"
                r="14"
                fill={inReturn ? '#FDE6B8' : '#FBF1D4'}
                stroke={isSelected('gate') ? '#C44522' : '#9A5B13'}
                strokeWidth={isSelected('gate') || inReturn ? 2.2 : 1.4}
              />
              <text x="195" y="473" textAnchor="middle" className="ka-gate-txt">g</text>
              <text x="172" y="472" textAnchor="end" className="ka-repeat-lbl" fill="#9A5B13">
                gate
              </text>
            </g>

            {/* Prelude */}
            <line x1="195" y1="494" x2="195" y2="483" stroke={inPrelude ? '#C44522' : '#2A313C'} strokeWidth="1.5" markerEnd={inPrelude ? 'url(#ka-arr-hi)' : 'url(#ka-arr)'} />
            <g className="ka-click" onClick={() => setSelected('prelude')} role="button" tabIndex={0} aria-label="Inspect Prelude">
              <rect
                x="105"
                y="494"
                width="180"
                height="44"
                rx="8"
                fill={inPrelude ? '#FEF4E6' : '#FFFFFF'}
                stroke={isSelected('prelude') ? '#C44522' : '#9A5B13'}
                strokeWidth={isSelected('prelude') || inPrelude ? 2 : 1.4}
              />
              <text x="195" y="514" textAnchor="middle" className="ka-node-bold">Prelude</text>
              <text x="195" y="529" textAnchor="middle" className="ka-node-sub">layers 0 to 5, run once</text>
            </g>

            {/* Embedding */}
            <line x1="195" y1="548" x2="195" y2="539" stroke="#2A313C" strokeWidth="1.4" markerEnd="url(#ka-arr)" />
            <g className="ka-click" onClick={() => setSelected('embedding')} role="button" tabIndex={0} aria-label="Inspect Embedding">
              <rect
                x="125"
                y="548"
                width="140"
                height="24"
                rx="5"
                fill="#FFFFFF"
                stroke={isSelected('embedding') ? '#C44522' : '#9AA4B2'}
                strokeWidth={isSelected('embedding') ? 2 : 1.2}
              />
              <text x="195" y="564" textAnchor="middle" className="ka-node-txt">Embedding</text>
            </g>
            <text x="195" y="586" textAnchor="middle" className="ka-italic-lbl">
              Input tokens
            </text>
          </svg>

          <div className="mono-phase-rail" role="tablist" aria-label="Forward pass phase">
            {PHASES.map((p, idx) => (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={phaseIdx === idx}
                className={phaseIdx === idx ? 'is-active' : undefined}
                onClick={() => {
                  setPlaying(false);
                  setPhaseIdx(idx);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mono-phase-caption">{PHASES[phaseIdx].summary}</p>
        </div>

        <aside className="mono-inspector" aria-live="polite">
          <h3>{detail.title}</h3>
          <dl className="mono-kv">
            <div>
              <dt>Weights</dt>
              <dd>{detail.weights}</dd>
            </div>
            <div>
              <dt>Hidden state and cache</dt>
              <dd>{detail.state}</dd>
            </div>
          </dl>
          <p>{detail.detail}</p>
          <div className="mono-inspector-picks" aria-label="Jump to diagram component">
            {(
              [
                ['prelude', 'Prelude'],
                ['gate', 'Gate g'],
                ['attention', 'Self-attention'],
                ['ffn', 'MoE / FFN'],
                ['residual', 'Residuals'],
                ['coda', 'Coda'],
              ] as [PartKey, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={selected === k ? 'is-on' : undefined}
                onClick={() => setSelected(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </aside>
      </div>
      <figcaption>
        Interactive Loop Transformer schematic inspired by bottom-to-top monograph diagrams. The
        prelude and coda run once; the middle 12 layers loop three times with the same weights,
        entering through the rank-64 cross-pass gate g.
      </figcaption>
    </figure>
  );
}
