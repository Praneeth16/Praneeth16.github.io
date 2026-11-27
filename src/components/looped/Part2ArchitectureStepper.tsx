import { useEffect, useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

type ArchMode = 'inkling' | 'dense' | 'moe' | 'race';

interface ArchConfig {
  label: string;
  totalSteps: number;
  appendStep: number;
  eqText: string;
  weightsLabel: string;
  kvLabel: string;
  posterStep: number;
}

const ARCH_MODES: Record<ArchMode, ArchConfig> = {
  inkling: {
    label: 'Inkling 2 Mini (looped)',
    totalSteps: 48,
    appendStep: 49,
    eqText: '48 = 6 + 3 x 12 + 6',
    weightsLabel: 'Weights (24)',
    kvLabel: 'KV cache (48)',
    posterStep: 28,
  },
  dense: {
    label: 'Dense (Qwen3.8-27B)',
    totalSteps: 24,
    appendStep: 25,
    eqText: '24 = 4 x 6',
    weightsLabel: 'Weights (24)',
    kvLabel: 'KV cache (24)',
    posterStep: 15,
  },
  moe: {
    label: 'Sparse MoE (Qwen3.6-35B)',
    totalSteps: 24,
    appendStep: 25,
    eqText: '24 = 4 x 6 (sparse)',
    weightsLabel: 'Weights (24)',
    kvLabel: 'KV cache (24)',
    posterStep: 15,
  },
  race: {
    label: 'Model A vs Model B race',
    totalSteps: 4,
    appendStep: 5,
    eqText: '4 steps = 4 steps',
    weightsLabel: 'Model A (400M)',
    kvLabel: 'Model B (100M)',
    posterStep: 3,
  },
};

function mapInklingStep(s: number) {
  if (s <= 0) return { physLayer: 0, block: 0, pass: 0, sampled: false, appended: false };
  if (s <= 6) return { physLayer: s, block: 1, pass: 0, sampled: false, appended: false };
  if (s <= 18) return { physLayer: 6 + (s - 6), block: s <= 12 ? 2 : 3, pass: 1, sampled: false, appended: false };
  if (s <= 30) return { physLayer: 6 + (s - 18), block: s <= 24 ? 2 : 3, pass: 2, sampled: false, appended: false };
  if (s <= 42) return { physLayer: 6 + (s - 30), block: s <= 36 ? 2 : 3, pass: 3, sampled: false, appended: false };
  if (s <= 48) return { physLayer: 18 + (s - 42), block: 4, pass: 4, sampled: s === 48, appended: false };
  return { physLayer: 24, block: 4, pass: 4, sampled: true, appended: true };
}

function mapLinearStep(s: number) {
  if (s <= 0) return { physLayer: 0, block: 0, pass: 0, sampled: false, appended: false };
  if (s <= 24) return { physLayer: s, block: Math.ceil(s / 6), pass: 1, sampled: s === 24, appended: false };
  return { physLayer: 24, block: 4, pass: 1, sampled: true, appended: true };
}

export default function Part2ArchitectureStepper() {
  const [mode, setMode] = useState<ArchMode>('inkling');
  const [step, setStep] = useState<number>(ARCH_MODES.inkling.posterStep);
  const [playing, setPlaying] = useState<boolean>(false);
  const [goodfireLens, setGoodfireLens] = useState<boolean>(false);

  const cfg = ARCH_MODES[mode];

  useEffect(() => {
    if (!playing) return;
    const base = mode === 'race' ? 900 : 260;
    let mult = 1;
    if (mode === 'inkling' && [6, 18, 30, 42, 48].includes(step)) mult = 3.5;
    else if (step === cfg.appendStep) mult = 4.2;
    else if (step === cfg.totalSteps) mult = 3.2;
    const id = window.setTimeout(() => {
      setStep((prev) => (prev >= cfg.appendStep ? 0 : prev + 1));
    }, Math.round(base * mult));
    return () => window.clearTimeout(id);
  }, [playing, step, mode, cfg.appendStep, cfg.totalSteps]);

  const handleModeChange = (next: string | null) => {
    if (!next || !(next in ARCH_MODES)) return;
    const key = next as ArchMode;
    setMode(key);
    setPlaying(false);
    setStep(ARCH_MODES[key].posterStep);
  };

  const isInkling = mode === 'inkling';
  const isMoe = mode === 'moe';
  const isRace = mode === 'race';
  const shownStep = Math.min(step, cfg.totalSteps);
  const info = isInkling ? mapInklingStep(step) : mapLinearStep(step);

  let phaseTitle = '';
  let phaseSub = '';
  let insightText = '';
  let insightStat = '';

  if (mode === 'inkling') {
    if (step <= 6) {
      phaseTitle = 'Block 1 (prelude, layers 0 to 5) runs once per token';
      phaseSub =
        step === 0
          ? 'First 6 of 48 logical layer visits build the prelude representation.'
          : `Physical layer ${step - 1} (visit ${step} of 48) writes its own KV and conv cache.`;
    } else if (step <= 18) {
      phaseTitle = 'Loop core (layers 6 to 17): pass 1 of 3';
      phaseSub = 'Block Attention Residuals mix earlier block outputs while building the first pass.';
    } else if (step <= 42) {
      const p = step <= 30 ? 2 : 3;
      phaseTitle = `Loop back into shared weights: pass ${p} of 3`;
      phaseSub = 'Restarts from prelude output and merges 48 cross-pass messages through the rank-64 gate.';
    } else if (step <= 48) {
      phaseTitle = 'Block 4 (coda, layers 18 to 23) runs once, then logits are sampled';
      phaseSub = '6 + 3 x 12 + 6 = 48 layer applications from 24 stored physical layers.';
    } else {
      phaseTitle = 'Token sampled and appended to context for the next autoregressive step';
      phaseSub = 'All 48 logical visits keep isolated KV cache and short-convolution state entries.';
    }
    insightText = goodfireLens
      ? 'Goodfire lens active: final Block 3 layer (0-indexed L17, Goodfire L18) spikes coordinate d_2027 to +32.4 on passes 1 and 2, then fires a negative cleanup spike on pass 3.'
      : '24 physical layers (~20 GB NVFP4/MXFP8) deliver 48 logical visits per token. Toggle the Goodfire lens to inspect coordinate d_2027.';
    insightStat = '5.4B effective active / token';
  } else if (mode === 'dense') {
    if (step <= 24) {
      const blk = Math.max(1, Math.ceil(Math.max(1, step) / 6));
      phaseTitle = `Block ${blk} of 4: every weight in the dense MLP fires once`;
      phaseSub =
        step === 0
          ? '24 unique weight layers with zero reuse across depth.'
          : `Layer ${step - 1} of 24 loads unique weights and activates 100% of parameters.`;
    } else {
      phaseTitle = 'Token sampled and appended, outer autoregressive loop repeats';
      phaseSub = '24 stored layers produce 24 visits and 24 KV cache slots.';
    }
    insightText =
      'Every token reads 100% of model weights from GPU HBM. On a single H100, a 27B dense model moves roughly 5x more active parameters per token than Inkling 2 Mini.';
    insightStat = '27B active / 27B stored';
  } else if (mode === 'moe') {
    if (step <= 24) {
      const blk = Math.max(1, Math.ceil(Math.max(1, step) / 6));
      phaseTitle = `Block ${blk} of 4: router activates top-8 of 128 experts`;
      phaseSub =
        step === 0
          ? 'Large stored capacity with a small active compute slice per layer.'
          : `Layer ${step - 1} of 24 leaves ~94% of experts idle while running one pass across depth.`;
    } else {
      phaseTitle = 'Token sampled with fast per-layer decode and fixed 24-layer depth';
      phaseSub = 'Sparse MoE trims per-layer FLOPs; depth looping adds serial reasoning steps without adding layers.';
    }
    insightText =
      'Sparse MoE cuts active FLOPs per layer, yet without looping, serial reasoning depth remains capped at one visit per physical layer.';
    insightStat = '3B active / 35B stored';
  } else {
    const s = Math.min(step, 4);
    if (step === 0) {
      phaseTitle = 'Both models read: "The database replica fell behind because the primary node..."';
      phaseSub = 'Play or scrub to compare four distinct blocks against one block looped four times.';
    } else if (step <= 4) {
      phaseTitle = `Sequential step ${s} of 4: both models execute block pass ${s}`;
      phaseSub = `Model A loads unique W${s}; Model B reuses W_shared on evolving hidden state h${s - 1} to h${s}.`;
    } else {
      phaseTitle = 'Both emit "stalled" after four sequential block runs';
      phaseSub = 'Model B cuts weight memory by 75% (100M vs 400M) while running the same 4 steps and 4 KV slots.';
    }
    insightText =
      'Reusing one block shrinks stored weights 4x while sequential depth, FLOPs, and per-pass KV cache remain unchanged.';
    insightStat = '4x less VRAM, 1x compute';
  }

  return (
    <section className="ls-stage ls-wide" aria-label="Interactive Inkling 2 Mini and baseline layer-sweep stepper">
      <div className="ls-stage-header">
        <SegmentedControl
          aria-label="Select architecture comparison"
          value={mode}
          onValueChange={handleModeChange}
          className="ls-seg-group"
        >
          {(Object.keys(ARCH_MODES) as ArchMode[]).map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {ARCH_MODES[key].label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <div className="ls-stage-controls">
          <button
            type="button"
            className="ls-play-btn"
            onClick={() => {
              if (!playing && step >= cfg.appendStep) setStep(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause sweep' : 'Play sweep'}
          </button>

          <label className="ls-scrubber-label">
            <span>Visit</span>
            <input
              type="range"
              min={0}
              max={cfg.appendStep}
              value={step}
              aria-label="Scrub layer visit"
              onChange={(e) => {
                setPlaying(false);
                setStep(Number(e.target.value));
              }}
            />
          </label>

          {isInkling && (
            <label className="ls-toggle-label">
              <input
                type="checkbox"
                checked={goodfireLens}
                onChange={(e) => setGoodfireLens(e.target.checked)}
              />
              <span>Goodfire d_2027 lens</span>
            </label>
          )}
        </div>
      </div>

      <div className="ls-stage-narrative">
        <p className="ls-stage-title">{phaseTitle}</p>
        <p className="ls-stage-sub">{phaseSub}</p>
      </div>

      <div className="ls-stage-canvas">
        {isRace ? (
          <RaceView step={Math.min(step, 4)} />
        ) : (
          <>
            <LayerSweepSvg
              mode={mode}
              step={step}
              info={info}
              goodfireLens={goodfireLens}
            />

            <div className="ls-telemetry">
              <div>
                <div className="ls-bar-row">
                  <span className="ls-bar-label">{cfg.weightsLabel}</span>
                  <div className="ls-strip">
                    {Array.from({ length: 24 }, (_, idx) => {
                      const i = idx + 1;
                      const isGlobal = i % 6 === 0;
                      const isActive = info.physLayer === i && !info.appended;
                      const cls = `ls-cell ${isGlobal ? 'global' : 'stored'}${isActive ? ' active' : ''}`;
                      return (
                        <span key={i} style={{ display: 'contents' }}>
                          {(i === 7 || i === 13 || i === 19) && <div className="ls-gap" />}
                          <div className={cls} title={`Physical layer ${i - 1}`} />
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="ls-bar-row">
                  <span className="ls-bar-label">{cfg.kvLabel}</span>
                  <div className="ls-strip">
                    {Array.from({ length: cfg.totalSteps }, (_, idx) => {
                      const i = idx + 1;
                      let cls = 'ls-cell';
                      if (i <= shownStep) {
                        if (isInkling) {
                          if (i <= 6) cls += ' global';
                          else if (i <= 18) cls += ' done-cobalt';
                          else if (i <= 30) cls += ' done-deep';
                          else if (i <= 42) cls += ' done-good';
                          else cls += ' global';
                        } else if (isMoe) {
                          cls += ' done-warn';
                        } else {
                          cls += ' done-deep';
                        }
                      }
                      if (i === shownStep && shownStep > 0 && !info.appended) cls += ' active';
                      const needsGap = isInkling
                        ? i === 7 || i === 19 || i === 31 || i === 43
                        : i === 7 || i === 13 || i === 19;
                      return (
                        <span key={i} style={{ display: 'contents' }}>
                          {needsGap && <div className="ls-gap" />}
                          <div className={cls} title={`KV cache slot ${i}`} />
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="ls-counter-col">
                <div className="ls-eq-text">{cfg.eqText}</div>
                <div className="ls-counter-val">
                  {shownStep} / {cfg.totalSteps}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="ls-insight-line">
          <span>{insightText}</span>
          <span className="ls-insight-stat">{insightStat}</span>
        </div>
      </div>
    </section>
  );
}

function LayerSweepSvg({
  mode,
  step,
  info,
  goodfireLens,
}: {
  mode: ArchMode;
  step: number;
  info: { physLayer: number; block: number; pass: number; sampled: boolean; appended: boolean };
  goodfireLens: boolean;
}) {
  const isInkling = mode === 'inkling';
  const isMoe = mode === 'moe';
  const activePhys = info.physLayer;
  const pass = info.pass;
  const loopActive = isInkling && pass >= 2 && pass <= 3 && !info.appended;
  const d2027Pos = isInkling && goodfireLens && (pass === 1 || pass === 2) && (activePhys >= 16 || pass === 2);
  const d2027Neg = isInkling && goodfireLens && pass === 3 && activePhys >= 16;

  const blocks = [
    { id: 1, x: 112, label: 'Block 1', sub: 'L0 to L5', start: 1 },
    { id: 2, x: 344, label: 'Block 2', sub: 'L6 to L11', start: 7 },
    { id: 3, x: 544, label: 'Block 3', sub: 'L12 to L17', start: 13 },
    { id: 4, x: 758, label: 'Block 4', sub: 'L18 to L23', start: 19 },
  ];

  return (
    <svg viewBox="0 0 980 356" role="img" aria-label="Animated layer-sweep diagram across 24 physical layers">
      <defs>
        <marker id="p2-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#2E3744" />
        </marker>
        <marker id="p2-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A5B13" />
        </marker>
      </defs>

      {isInkling && (
        <g>
          <rect
            x="322"
            y="64"
            width="388"
            height="218"
            rx="8"
            fill={pass >= 1 && pass <= 3 ? '#EBF2FC' : '#FFFFFF'}
            stroke={pass >= 1 && pass <= 3 ? '#174EA6' : '#93B6E8'}
            strokeWidth={pass >= 1 && pass <= 3 ? 2 : 1.4}
            strokeDasharray="7 5"
          />
          <text x="340" y="86" fontFamily="Inclusive Sans, sans-serif" fontSize="13.5" fontWeight="700" fill="#174EA6">
            Looped core: 3 passes, shared weights
          </text>

          {[1, 2, 3].map((pNum, idx) => {
            const cx = 612 + idx * 24;
            const done = pass > pNum || (pass === pNum && activePhys >= 18) || info.sampled;
            const curr = pass === pNum && !info.sampled;
            return (
              <g key={pNum}>
                <circle
                  cx={cx}
                  cy="82"
                  r="9.5"
                  fill={curr ? '#174EA6' : done ? '#D8E6FB' : '#FFFFFF'}
                  stroke={curr || done ? '#174EA6' : '#CBD5E1'}
                  strokeWidth="1.4"
                />
                <text
                  x={cx}
                  y="86"
                  textAnchor="middle"
                  fontFamily="DM Mono, monospace"
                  fontSize="11"
                  fontWeight="600"
                  fill={curr ? '#FFFFFF' : done ? '#174EA6' : '#4E5969'}
                >
                  {pNum}
                </text>
              </g>
            );
          })}

          <rect
            x="386"
            y="12"
            width="260"
            height="24"
            rx="4"
            fill="#FEF4E6"
            stroke="#9A5B13"
            strokeWidth="1"
            opacity={loopActive ? 1 : 0.72}
          />
          <text x="516" y="28" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12" fontWeight="600" fill="#9A5B13">
            Cross-pass message from previous pass
          </text>
          <path
            d="M 684 114 L 684 44 L 302 44 L 302 152"
            fill="none"
            stroke="#9A5B13"
            strokeWidth={loopActive ? 2.4 : 1.5}
            opacity={loopActive ? 1 : 0.35}
            markerEnd="url(#p2-warn)"
          />
          <polygon
            points="302,155 316,174 302,193 288,174"
            fill={loopActive ? '#FEF4E6' : '#FFFFFF'}
            stroke={loopActive ? '#9A5B13' : '#4E5969'}
            strokeWidth="1.6"
          />
          <text
            x="302"
            y="210"
            textAnchor="middle"
            fontFamily="DM Mono, monospace"
            fontSize="11"
            fontWeight="600"
            fill={loopActive ? '#9A5B13' : '#4E5969'}
          >
            gate
          </text>
        </g>
      )}

      {isMoe && (
        <g>
          <text x="516" y="32" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12.5" fontWeight="600" fill="#9A5B13">
            Active layer router: top-8 of 128 experts fired (illustrative 16-expert slice)
          </text>
          {Array.from({ length: 16 }, (_, e) => {
            const ex = 276 + e * 30;
            const activeExpert = activePhys > 0 && ((e + activePhys * 3) % 5 === 0 || (e + activePhys) % 7 === 0);
            return (
              <rect
                key={e}
                x={ex}
                y="42"
                width="22"
                height="16"
                rx="3"
                fill={activeExpert ? '#9A5B13' : '#DDE3EC'}
                stroke={activeExpert ? '#0E131A' : '#CBD5E1'}
              />
            );
          })}
        </g>
      )}

      <rect x="16" y="152" width="60" height="44" rx="5" fill="#FFFFFF" stroke="#0E131A" strokeWidth="1.6" />
      <text x="46" y="179" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="14" fontWeight="600" fill="#0E131A">
        x_t
      </text>
      <text x="46" y="212" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12" fill="#4E5969">
        Input
      </text>
      <line x1="76" y1="174" x2="108" y2="174" stroke="#2E3744" strokeWidth="1.6" markerEnd="url(#p2-arr)" />

      {isInkling ? (
        <>
          <line x1="258" y1="174" x2="286" y2="174" stroke="#2E3744" strokeWidth="1.6" markerEnd="url(#p2-arr)" />
          <line x1="316" y1="174" x2="340" y2="174" stroke={loopActive ? '#174EA6' : '#2E3744'} strokeWidth="1.6" markerEnd="url(#p2-arr)" />
        </>
      ) : (
        <line x1="258" y1="174" x2="340" y2="174" stroke="#2E3744" strokeWidth="1.6" markerEnd="url(#p2-arr)" />
      )}
      <line x1="490" y1="174" x2="540" y2="174" stroke="#2E3744" strokeWidth="1.6" markerEnd="url(#p2-arr)" />
      <line x1="690" y1="174" x2="754" y2="174" stroke="#2E3744" strokeWidth="1.6" markerEnd="url(#p2-arr)" />

      {blocks.map((b) => {
        const isActiveBlock = info.block === b.id && !info.appended;
        const borderCol = isActiveBlock ? (isMoe ? '#9A5B13' : '#174EA6') : '#CBD5E1';
        return (
          <g key={b.id}>
            <rect
              x={b.x}
              y="114"
              width="146"
              height="122"
              rx="6"
              fill="#FFFFFF"
              stroke={borderCol}
              strokeWidth={isActiveBlock ? 2 : 1.3}
            />
            <text x={b.x + 73} y="254" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="13" fontWeight="700" fill="#0E131A">
              {b.label}
            </text>
            <text x={b.x + 73} y="270" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="11.5" fill="#4E5969">
              {b.sub}
            </text>

            {[0, 1, 2, 3, 4, 5].map((i) => {
              const layerNum = b.start + i;
              const bx = b.x + 13 + i * 21;
              const isGlobal = i === 5;
              const isCurrentLayer = activePhys === layerNum && !info.appended;
              const isPassedLayer = !isInkling
                ? layerNum < activePhys || info.appended
                : (b.id === 1 && step > layerNum) ||
                  (b.id === 4 && step >= 42 + (layerNum - 18)) ||
                  ((b.id === 2 || b.id === 3) && pass >= 1 && (layerNum < activePhys || pass === 4));

              let fill = isGlobal ? '#94A3B8' : '#CBD5E1';
              let stroke = 'none';
              if (isCurrentLayer) {
                fill = isMoe ? '#9A5B13' : '#174EA6';
                stroke = '#0E131A';
              } else if (isPassedLayer) {
                fill = isGlobal ? (isMoe ? '#C27824' : '#3B73CC') : isMoe ? '#F2D0A4' : '#93B6E8';
              }

              if (isInkling && goodfireLens && layerNum === 18) {
                if (d2027Pos) {
                  fill = '#137333';
                  stroke = '#0E131A';
                } else if (d2027Neg) {
                  fill = '#B3261E';
                  stroke = '#0E131A';
                }
              }

              return (
                <rect
                  key={layerNum}
                  x={bx}
                  y="128"
                  width="14"
                  height="94"
                  rx="2.5"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={stroke === 'none' ? 0 : 1.6}
                />
              );
            })}
          </g>
        );
      })}

      {isInkling && goodfireLens && (
        <text
          x="617"
          y="300"
          textAnchor="middle"
          fontFamily="DM Mono, monospace"
          fontSize="11.5"
          fontWeight="600"
          fill={d2027Neg ? '#B3261E' : '#137333'}
        >
          {d2027Neg
            ? 'L17 (Goodfire L18) d_2027 negative cleanup on final pass'
            : d2027Pos
              ? 'L17 (Goodfire L18) d_2027 spikes +32.4 to tag Block 3'
              : 'Watching L17 (Goodfire L18) coordinate d_2027'}
        </text>
      )}

      <line
        x1="904"
        y1="174"
        x2="924"
        y2="174"
        stroke={info.sampled ? '#174EA6' : '#94A3B8'}
        strokeWidth="1.6"
        markerEnd="url(#p2-arr)"
      />
      <rect
        x="926"
        y="152"
        width="46"
        height="44"
        rx="5"
        fill={info.sampled ? '#EBF2FC' : '#FFFFFF'}
        stroke={info.sampled ? '#174EA6' : '#CBD5E1'}
        strokeWidth={info.sampled ? 1.8 : 1.3}
      />
      <text
        x="949"
        y="179"
        textAnchor="middle"
        fontFamily="DM Mono, monospace"
        fontSize="12.5"
        fontWeight="600"
        fill={info.sampled ? '#174EA6' : '#4E5969'}
      >
        {info.sampled ? 'next' : '?'}
      </text>
      <text x="949" y="212" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="11.5" fill={info.sampled ? '#174EA6' : '#4E5969'}>
        Sampled
      </text>

      {isInkling ? (
        <g>
          <path d="M 185 282 L 185 330 L 831 330 L 831 282" fill="none" stroke="#174EA6" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="417" y1="282" x2="417" y2="330" stroke="#174EA6" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="617" y1="282" x2="617" y2="330" stroke="#174EA6" strokeWidth="1.3" strokeDasharray="4 3" />
          <rect x="272" y="318" width="470" height="24" rx="4" fill="#FFFFFF" stroke="#93B6E8" />
          <text x="507" y="334" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12" fontWeight="600" fill="#174EA6">
            Block Attention Residuals: each layer reads a learned mix of earlier blocks
          </text>
        </g>
      ) : (
        <g>
          <line x1="185" y1="328" x2="831" y2="328" stroke="#94A3B8" strokeWidth="1.4" />
          <rect x="300" y="316" width="414" height="24" rx="4" fill="#FFFFFF" stroke="#CBD5E1" />
          <text x="507" y="332" textAnchor="middle" fontFamily="Inclusive Sans, sans-serif" fontSize="12" fontWeight="600" fill="#2E3744">
            Standard cumulative residual stream: x + Attn(x) + MLP(x)
          </text>
        </g>
      )}
    </svg>
  );
}

function RaceView({ step }: { step: number }) {
  return (
    <div className="ls-race-grid">
      <div className="ls-race-col">
        <h4>Model A: four distinct blocks</h4>
        <p className="ls-race-sub">Four unique weight banks, one pass each</p>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className={`ls-race-row${step === n ? ' is-active' : ''}`}>
            <span>Block {n} (unique W{n})</span>
            <span>{step >= n ? `h${n}, KV[${n}]` : 'waiting'}</span>
          </div>
        ))}
        <div className="ls-race-metrics">
          <div>
            <strong>400M</strong>
            <span>Stored weights</span>
          </div>
          <div>
            <strong>{step} / 4</strong>
            <span>Block runs</span>
          </div>
          <div>
            <strong>{step} / 4</strong>
            <span>KV slots</span>
          </div>
        </div>
      </div>

      <div className="ls-race-col is-accent">
        <h4>Model B: one shared block looped four times</h4>
        <p className="ls-race-sub">One weight bank reused across four sequential passes</p>
        <div className={`ls-race-row${step >= 1 && step <= 4 ? ' is-active' : ''}`}>
          <span>Shared block (single W_shared)</span>
          <span>{step === 0 ? 'waiting' : `Pass ${step} of 4 (h${step - 1} -> h${step})`}</span>
        </div>
        <div className="ls-race-row">
          <span>Active weight memory</span>
          <span>Fixed across all four passes</span>
        </div>
        <div className="ls-race-row">
          <span>KV cache entries written</span>
          <span>{step} of 4 per-pass slots</span>
        </div>
        <div className="ls-race-metrics">
          <div>
            <strong style={{ color: '#137333' }}>100M</strong>
            <span>Stored (-75%)</span>
          </div>
          <div>
            <strong>{step} / 4</strong>
            <span>Block runs (same)</span>
          </div>
          <div>
            <strong>{step} / 4</strong>
            <span>KV slots (same)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
