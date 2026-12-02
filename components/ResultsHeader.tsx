import Link from 'next/link';
import { sampleProject } from '@/lib/mockData';

export default function ResultsHeader({ active }: { active: 'scorecard' | 'impact' }) {
  return (
    <>
      <div className="row between items-end gap-16">
        <div className="stack" style={{ gap: 6 }}>
          <span className="eyebrow">
            {sampleProject.name} · {sampleProject.agency} · {sampleProject.units} units · {sampleProject.state}
          </span>
          <h1 className="title">Pre-screening results</h1>
        </div>
        <div className="row gap-8">
          <Link href="/assess/review" className="btn btn-secondary btn-sm">Edit answers</Link>
          <button type="button" className="btn btn-secondary btn-sm">Export JSON</button>
        </div>
      </div>
      <nav aria-label="Results views" className="tabs">
        <Link href="/results" aria-current={active === 'scorecard' ? 'page' : undefined}>Scorecard</Link>
        <Link href="/results/impact" aria-current={active === 'impact' ? 'page' : undefined}>Impact estimate</Link>
      </nav>
    </>
  );
}
