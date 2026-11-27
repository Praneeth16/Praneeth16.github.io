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
    heading: 'Reusing a Transformer block without cutting the work',
    summary:
      'Traces how Transformers evolved from Vaswani 2017 and ALBERT to modern prelude-core-coda looped MoE architectures, what stays fixed versus what evolves across passes, and how Goodfire uncovered the d_2027 cross-loop signal.',
    href: '/blog/looped-transformers-part-1/',
    cta: 'Read Part 1: Architecture breakdown',
    specs: [
      ['Core architecture', '6 prelude + 12 core (x3) + 6 coda'],
      ['Interactive tools', 'Tap-to-inspect diagram + 4-stage stepper'],
      ['Systems insight', '75% smaller weight memory, 1x compute'],
    ],
    plate: '/art/part1-plate-loop.jpg',
    plateAlt:
      'Ink and watercolor monograph plate comparing Dense stacked stone, Sparse MoE drawers, and a compact looped gyroscope',
  },
  part2: {
    heading: 'Running Inkling 2 Mini on Databricks AI Runtime',
    summary:
      'A standalone enterprise field guide: verifying Thinking Machines Lab Inkling 2 Mini, tracing its 24-to-48 forward pass, deploying on Databricks Custom LLM Serving (GPU_XLARGE), and testing break-even H100 economics.',
    href: '/blog/looped-transformers-part-2/',
    cta: 'Read Part 2: Databricks AIR field guide',
    specs: [
      ['Databricks runtime', 'AIR Standard v6, 1x H100 (80 GB, $7.00/hr)'],
      ['Interactive tools', '48-visit layer sweep + live H100 cost model'],
      ['First pilot verdict', 'PDF/invoice extraction (-50% to -63% cost)'],
    ],
    plate: '/art/part2-plate-night.jpg',
    plateAlt:
      'Nocturnal brass and cobalt scientific balance weighing a dense glass tower against a compact looped crystal prism',
  },
};

export default function HomeSeriesTransect() {
  const [tab, setTab] = useState<SeriesTab>('part1');
  const active = SERIES_DATA[tab];

  return (
    <div className="hm-transect-wrap">
      <div className="hm-transect-head">
        <h2 id="series-heading">Looped Transformers: two-part field guide</h2>
        <SegmentedControl
          aria-label="Choose series part"
          value={tab}
          onValueChange={(v) => {
            if (v === 'part1' || v === 'part2') setTab(v);
          }}
          className="hm-seg"
        >
          <SegmentedControlItem value="part1">Part 1: Architecture</SegmentedControlItem>
          <SegmentedControlItem value="part2">Part 2: Databricks AIR</SegmentedControlItem>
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
