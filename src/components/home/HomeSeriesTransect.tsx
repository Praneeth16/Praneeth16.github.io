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
    heading: 'How 24 layers do 48 steps',
    summary:
      'How can the same layer do something different on its second pass? Follow one invoice through Inkling 2 Mini and see how information travels between passes.',
    href: '/blog/looped-transformers-part-1/',
    cta: 'Read Part 1, architecture breakdown',
    specs: [
      ['Core structure', '6 prelude layers, 12 looped layers run 3 times, 6 coda layers'],
      ['Interactive diagrams', 'Inspect the loop and compare four architectures'],
      ['Key question', 'Which tasks benefit from extra passes?'],
    ],
    plate: '/art/part1-plate-loop.jpg',
    plateAlt:
      'Ink and watercolor diagram comparing dense stacked blocks, sparse mixture of experts routing, and a compact looped core',
  },
  part2: {
    heading: 'Running Inkling 2 Mini on Databricks AI Runtime',
    summary:
      'Try the invoice check in a Databricks notebook. Then compare the cost of 1,000 correct results at the same utilization and at the same request volume.',
    href: '/blog/looped-transformers-part-2/',
    cta: 'Read Part 2, Databricks field guide',
    specs: [
      ['Databricks hardware', 'Example setup with one H100 on AI Runtime'],
      ['Interactive tools', 'Layer explorer and serving cost calculator'],
      ['Cost scenarios', 'Invoice extraction, document Q&A and ticket routing'],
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
