import { useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

type SeriesTab = 'part1' | 'part2';

const SERIES_DATA: Record<
  SeriesTab,
  {
    heading: string;
    summary: string;
    href: string;
    cta: string;
    specs: [string, string][];
    plate: string;
    plateAlt: string;
  }
> = {
  part1: {
    heading: 'How looped transformers reuse weights without skipping work',
    summary:
      'This first article walks through how a standard transformer runs, why researchers started reusing middle layers across passes, and what changes inside the model on each pass. It ends with the memory and bandwidth math that decides whether looping saves money.',
    href: '/blog/looped-transformers-part-1/',
    cta: 'Read Part 1, architecture breakdown',
    specs: [
      ['Core structure', '6 prelude layers, 12 looped layers run 3 times, 6 coda layers'],
      ['Interactive diagrams', 'Clickable loop diagram and four architecture steppers'],
      ['Main trade off', 'Smaller weight memory with the same number of layer runs'],
    ],
    plate: '/art/part1-plate-loop.jpg',
    plateAlt:
      'Ink and watercolor diagram comparing dense stacked blocks, sparse mixture of experts routing, and a compact looped core',
  },
  part2: {
    heading: 'Running Inkling 2 Mini on Databricks AI Runtime',
    summary:
      'The second article takes Thinking Machines Lab Inkling 2 Mini from a single forward pass to a running Databricks endpoint. It covers the AI Runtime notebook setup, Custom LLM Serving on one H100 GPU, and a calculator for comparing cost per thousand requests.',
    href: '/blog/looped-transformers-part-2/',
    cta: 'Read Part 2, Databricks field guide',
    specs: [
      ['Databricks hardware', 'AI Runtime Standard v6 on one H100 GPU ($7.00 per hour)'],
      ['Interactive tools', '48 layer sweep visualizer and live H100 cost calculator'],
      ['Best first pilot', 'Complex PDF and invoice extraction (50% to 63% lower cost)'],
    ],
    plate: '/art/part2-plate-balance.jpg',
    plateAlt:
      'Watercolor brass and ceramic cobalt balance scale weighing a tall stack of dense layers against a compact looped crystal core',
  },
};

export default function HomeSeriesTransect() {
  const [tab, setTab] = useState<SeriesTab>('part1');
  const active = SERIES_DATA[tab];

  return (
    <div className="hm-transect-wrap">
      <div className="hm-transect-head">
        <h2 id="series-heading">Looped transformers in two parts</h2>
        <SegmentedControl
          aria-label="Choose series part"
          value={tab}
          onValueChange={(v) => {
            if (v === 'part1' || v === 'part2') setTab(v);
          }}
          className="hm-seg"
        >
          <SegmentedControlItem value="part1">Part 1, architecture</SegmentedControlItem>
          <SegmentedControlItem value="part2">Part 2, Databricks AIR</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div className="hm-transect-grid">
        <div className="hm-transect-plate">
          <img src={active.plate} alt={active.plateAlt} loading="eager" />
        </div>

        <div className="hm-transect-copy">
          <h3>{active.heading}</h3>
          <p>{active.summary}</p>
          <dl className="hm-kv-list">
            {active.specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <a className="hm-link-arrow" href={active.href}>
            {active.cta} <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}
