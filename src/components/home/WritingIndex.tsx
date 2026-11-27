import { useEffect, useState } from 'react';
import { createAgent, registerTools } from '@ui-sdk/react/agent';
import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';

type Essay = {
  type: string;
  title: string;
  summary: string;
  href: string;
  date: string;
  meta: string;
  depth?: number;
};

export default function WritingIndex({ essays }: { essays: Essay[] }) {
  useEffect(() => registerTools(createAgent(), { allow: () => true }), []);
  const [view, setView] = useState<string | null>('all');
  const shown = essays.filter(
    (e) =>
      view === 'all' ||
      (view === 'stories'
        ? ['Visual story', 'Interactive essay'].includes(e.type)
        : ['Benchmark', 'Interactive study'].includes(e.type)),
  );

  return (
    <>
      <div className="hs-filter-row">
        <SegmentedControl
          aria-label="Filter writing"
          value={view}
          onValueChange={setView}
          className="hs-filters"
        >
          <SegmentedControlItem value="all">All writing</SegmentedControlItem>
          <SegmentedControlItem value="stories">Visual essays</SegmentedControlItem>
          <SegmentedControlItem value="studies">Experiments</SegmentedControlItem>
        </SegmentedControl>
        <span aria-live="polite" className="hs-count">
          Showing {shown.length} field notes
        </span>
      </div>

      <div className="hs-table-head" aria-hidden="true">
        <span>Essay and scope</span>
        <span>Format</span>
        <span>Published</span>
        <span>Depth</span>
      </div>

      <div className="hs-essays">
        {shown.map((post) => {
          const filled = post.depth ?? 3;
          return (
            <a key={post.href} className="hs-essay" href={post.href}>
              <div className="hs-essay-main">
                <h3>{post.title}</h3>
                <p>{post.summary}</p>
              </div>
              <span className="hs-essay-kind">{post.meta}</span>
              <time className="hs-essay-date">{post.date}</time>
              <span className="hs-depth-cells" aria-hidden="true">
                {[1, 2, 3, 4].map((slot) => (
                  <i key={slot} className={slot <= filled ? 'is-on' : undefined} />
                ))}
              </span>
            </a>
          );
        })}
      </div>
    </>
  );
}
