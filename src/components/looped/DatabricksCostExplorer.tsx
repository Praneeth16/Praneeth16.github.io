import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

type PresetKey = 'extraction' | 'qa' | 'routing';

interface WorkloadPreset {
  label: string;
  baselineName: string;
  baselineGpuPrice: number;
  baselineTokPerSec: number;
  baselineOutTokens: number;
  baselineRetryPct: number;
  baselineFallbackPct: number;
  inklingGpuPrice: number;
  inklingTokPerSec: number;
  inklingRetryPct: number;
  inklingFallbackPct: number;
  fallbackCostUsd: number;
  defaultUtilPct: number;
  defaultVerbosity: number;
}

const PRESETS: Record<PresetKey, WorkloadPreset> = {
  extraction: {
    label: 'PDF and invoice extraction',
    baselineName: 'Qwen3.8-27B (1x H100, $7.00/hr)',
    baselineGpuPrice: 7.0,
    baselineTokPerSec: 240,
    baselineOutTokens: 400,
    baselineRetryPct: 4,
    baselineFallbackPct: 3,
    inklingGpuPrice: 7.0,
    inklingTokPerSec: 650,
    inklingRetryPct: 2,
    inklingFallbackPct: 2,
    fallbackCostUsd: 0.008,
    defaultUtilPct: 40,
    defaultVerbosity: 1.0,
  },
  qa: {
    label: 'Short doc Q&A',
    baselineName: 'Qwen3.8-27B (1x H100, $7.00/hr)',
    baselineGpuPrice: 7.0,
    baselineTokPerSec: 180,
    baselineOutTokens: 300,
    baselineRetryPct: 2,
    baselineFallbackPct: 2,
    inklingGpuPrice: 7.0,
    inklingTokPerSec: 450,
    inklingRetryPct: 6,
    inklingFallbackPct: 8,
    fallbackCostUsd: 0.008,
    defaultUtilPct: 35,
    defaultVerbosity: 1.0,
  },
  routing: {
    label: 'Ticket routing (control)',
    baselineName: 'Qwen3.5-4B (1x A10G, $1.40/hr)',
    baselineGpuPrice: 1.4,
    baselineTokPerSec: 220,
    baselineOutTokens: 150,
    baselineRetryPct: 3,
    baselineFallbackPct: 4,
    inklingGpuPrice: 7.0,
    inklingTokPerSec: 700,
    inklingRetryPct: 1,
    inklingFallbackPct: 1,
    fallbackCostUsd: 0.003,
    defaultUtilPct: 30,
    defaultVerbosity: 1.0,
  },
};

function computeCostPer1k(
  gpuPricePerHr: number,
  tokPerSec: number,
  utilPct: number,
  outTokens: number,
  retryPct: number,
  fallbackPct: number,
  fallbackCostUsd: number,
): number {
  const effectiveTokPerSec = tokPerSec * (utilPct / 100);
  const reqPerHr = (effectiveTokPerSec * 3600) / outTokens;
  const gpuCostPer1k = ((gpuPricePerHr * 1000) / reqPerHr) * (1 + retryPct / 100);
  const fallbackCostPer1k = (fallbackPct / 100) * 1000 * fallbackCostUsd;
  return gpuCostPer1k + fallbackCostPer1k;
}

export default function DatabricksCostExplorer() {
  const [presetKey, setPresetKey] = useState<PresetKey>('extraction');
  const p = PRESETS[presetKey];

  const [utilPct, setUtilPct] = useState<number>(p.defaultUtilPct);
  const [verbosity, setVerbosity] = useState<number>(p.defaultVerbosity);
  const [inklingTokPerSec, setInklingTokPerSec] = useState<number>(p.inklingTokPerSec);
  const [inklingFallbackPct, setInklingFallbackPct] = useState<number>(p.inklingFallbackPct);

  const handlePresetChange = (next: string | null) => {
    if (!next || !(next in PRESETS)) return;
    const key = next as PresetKey;
    const nextPreset = PRESETS[key];
    setPresetKey(key);
    setUtilPct(nextPreset.defaultUtilPct);
    setVerbosity(nextPreset.defaultVerbosity);
    setInklingTokPerSec(nextPreset.inklingTokPerSec);
    setInklingFallbackPct(nextPreset.inklingFallbackPct);
  };

  const baselineCost = computeCostPer1k(
    p.baselineGpuPrice,
    p.baselineTokPerSec,
    utilPct,
    p.baselineOutTokens,
    p.baselineRetryPct,
    p.baselineFallbackPct,
    p.fallbackCostUsd,
  );

  const inklingOutTokens = Math.round(p.baselineOutTokens * verbosity);
  const inklingCost = computeCostPer1k(
    p.inklingGpuPrice,
    inklingTokPerSec,
    utilPct,
    inklingOutTokens,
    p.inklingRetryPct,
    inklingFallbackPct,
    p.fallbackCostUsd,
  );

  const maxCost = Math.max(baselineCost, inklingCost, 1);
  const deltaPct = ((inklingCost - baselineCost) / baselineCost) * 100;
  const inklingWins = inklingCost < baselineCost;
  const speedupRatio = inklingTokPerSec / p.baselineTokPerSec;
  const requiredRatio =
    (p.inklingGpuPrice / p.baselineGpuPrice) *
    verbosity *
    ((1 + p.inklingRetryPct / 100) / (1 + p.baselineRetryPct / 100));

  return (
    <section className="ls-stage" aria-label="Interactive Databricks serving cost and break-even calculator">
      <div className="ls-stage-header">
        <SegmentedControl
          aria-label="Select enterprise workload preset"
          value={presetKey}
          onValueChange={handlePresetChange}
          className="ls-seg-group"
        >
          {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
            <SegmentedControlItem key={key} value={key}>
              {PRESETS[key].label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      <div className="ls-calc-grid">
        <div className="ls-slider-list">
          <div className="ls-slider-item">
            <label htmlFor="calc-util">
              Average endpoint utilization
              <span>{utilPct}%</span>
            </label>
            <input
              id="calc-util"
              type="range"
              min={15}
              max={80}
              step={5}
              value={utilPct}
              onChange={(e) => setUtilPct(Number(e.target.value))}
            />
          </div>

          <div className="ls-slider-item">
            <label htmlFor="calc-verb">
              Inkling output verbosity ({inklingOutTokens} vs {p.baselineOutTokens} tok)
              <span>{verbosity.toFixed(2)}x</span>
            </label>
            <input
              id="calc-verb"
              type="range"
              min={0.9}
              max={1.6}
              step={0.02}
              value={verbosity}
              onChange={(e) => setVerbosity(Number(e.target.value))}
            />
          </div>

          <div className="ls-slider-item">
            <label htmlFor="calc-tps">
              Inkling 2 Mini aggregate H100 throughput
              <span>{inklingTokPerSec} tok/s</span>
            </label>
            <input
              id="calc-tps"
              type="range"
              min={250}
              max={1100}
              step={25}
              value={inklingTokPerSec}
              onChange={(e) => setInklingTokPerSec(Number(e.target.value))}
            />
          </div>

          <div className="ls-slider-item">
            <label htmlFor="calc-fb">
              Inkling fallback rate (${p.fallbackCostUsd.toFixed(3)}/call)
              <span>{inklingFallbackPct}%</span>
            </label>
            <input
              id="calc-fb"
              type="range"
              min={0}
              max={50}
              step={1}
              value={inklingFallbackPct}
              onChange={(e) => setInklingFallbackPct(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="ls-calc-output">
          <div className="ls-calc-bar-group">
            <div className="ls-calc-bar-head">
              <span>{p.baselineName}</span>
              <strong>${baselineCost.toFixed(2)} / 1k</strong>
            </div>
            <div className="ls-calc-track">
              <div
                className="ls-calc-fill"
                style={{ width: `${Math.min(100, (baselineCost / maxCost) * 100)}%` }}
              />
            </div>
          </div>

          <div className="ls-calc-bar-group">
            <div className="ls-calc-bar-head">
              <span>Inkling 2 Mini (1x H100, $7.00/hr)</span>
              <strong>${inklingCost.toFixed(2)} / 1k</strong>
            </div>
            <div className="ls-calc-track">
              <div
                className={`ls-calc-fill ${inklingWins ? 'is-good' : 'is-warn'}`}
                style={{ width: `${Math.min(100, (inklingCost / maxCost) * 100)}%` }}
              />
            </div>
          </div>

          <div className="ls-calc-verdict">
            <strong style={{ color: inklingWins ? '#137333' : '#9A5B13' }}>
              {inklingWins
                ? `Inkling 2 Mini saves ${Math.abs(deltaPct).toFixed(0)}% per 1,000 qualifying results`
                : `Baseline wins by ${Math.abs(deltaPct).toFixed(0)}% per 1,000 qualifying results`}
            </strong>
            <span>
              Throughput ratio: {speedupRatio.toFixed(2)}x vs GPU-and-verbosity break-even floor of{' '}
              {requiredRatio.toFixed(2)}x (before fallback difference). Try sliding verbosity to
              1.38x on extraction to reproduce Artificial Analysis's +38% CoT overhead.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
