import metadata from '../generated/article-meta.json';
import systemOne from '../generated/system-one/article-meta.json';
import rss from '@astrojs/rss';

export async function GET(context) {
  return rss({
    title: 'Praneeth Paikray',
    description: 'Architecture breakdowns, experiments, and Databricks benchmarks on AI systems.',
    site: context.site,
    items: [
      {
        title: 'Looped Transformers, Part 1: Reusing weights without skipping the work',
        description:
          'How Transformers moved from fixed layer stacks to looped Mixture-of-Experts cores, what changes across passes, and why stored parameters never predict serving cost.',
        pubDate: new Date('2026-11-27T00:00:00Z'),
        link: '/blog/looped-transformers-part-1/',
        categories: ['Transformers', 'Looped LLMs', 'Architecture'],
      },
      {
        title: 'Looped Transformers, Part 2: Running Inkling 2 Mini on Databricks AI Runtime',
        description:
          'Tracing the 24-physical to 48-logical layer pass, deploying on Databricks Custom LLM Serving, and modeling break-even serving economics across four enterprise workloads.',
        pubDate: new Date('2026-11-27T00:00:00Z'),
        link: '/blog/looped-transformers-part-2/',
        categories: ['Databricks', 'AI Runtime', 'Inkling 2 Mini', 'Serving Economics'],
      },
      {
        title: 'Can One Model Fix Another by Editing Its Weights?',
        description:
          'A 7-line script took a small model from 7% to 61% on a math test, with no training. Twelve searches show how often that happens.',
        pubDate: new Date('2026-11-14T00:00:00Z'),
        link: '/blog/gepa-edits-weights/',
        categories: ['LLMs', 'Weights', 'GEPA', 'Evaluation'],
      },
      {
        title: 'Before the Answer: How a Language Model Is Made',
        description:
          'One question travels from raw web text through tokens, attention, cluster-scale training, and feedback to its first streamed answer. Sixteen animated drawings, three things that break, and a scaling lab.',
        pubDate: new Date('2026-11-02T00:00:00Z'),
        link: '/blog/how-llms-are-built/',
        categories: ['LLMs', 'Training', 'Visual explanation'],
      },
      {
        title: 'Databricks Is Databricks for Agents',
        description:
          'The Databricks agent platform: execution, context, governance, MLflow, AIR with NVIDIA, and open-model serving.',
        pubDate: new Date('2026-10-31T00:00:00Z'),
        link: '/blog/databricks-for-agents/',
        categories: ['Databricks', 'Agents', 'MLflow', 'AI Runtime'],
      },
      {
        title: 'Reading Tastes, Ranking Titles',
        description:
          'An interactive guide to Netflix GenRec and the evolution of language-based recommendation.',
        pubDate: new Date('2026-10-02T00:00:00Z'),
        link: '/blog/genrec/',
        categories: ['Recommendation', 'LLMs', 'GenRec'],
      },
      {
        title: 'WTF Is a System One Model?',
        description: systemOne.subtitle,
        pubDate: new Date('2026-09-26T00:00:00Z'),
        link: '/blog/wtf-is-a-system-one-model/',
        categories: ['Jev', 'Routing', 'Evaluation'],
      },
      {
        title: 'Adapting Jev to Your Domain with GEPA',
        description: metadata.subtitle,
        pubDate: new Date('2026-09-20T00:00:00Z'),
        link: '/blog/adapting-jev-with-gepa/',
        categories: ['Jev', 'GEPA', 'Evaluation'],
      },
    ],
  });
}
