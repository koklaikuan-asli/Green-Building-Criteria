import Link from 'next/link';
import Stepper, { reviewStep } from '@/components/Stepper';
import Notice from '@/components/Notice';
import { WarnIcon } from '@/components/Icons';
import { currentCriteriaSet } from '@/config/criteria';
import { pillarResults, sampleAnswers, sampleProject } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';

const { criteria, pillars, version, status } = currentCriteriaSet;

/** Criteria the sample answers leave unanswered. */
const gaps = criteria
  .filter((c) => !(c.id in sampleAnswers))
  .map((c) => ({ id: c.id, title: c.title, pillar: pillars.find((p) => p.id === c.pillar)?.name, href: `/assess/${c.pillar}` }));

const totalCriteria = criteria.length;
const missing = '–';

export default async function ReviewPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('review', (await searchParams).state);
  const complete = state === 'complete';
  const nothing = state === 'nothing-answered';
  const projectIncomplete = state === 'project-incomplete';

  const answered = complete ? totalCriteria : nothing ? 0 : totalCriteria - gaps.length;
  const rows = pillarResults.map((p) => {
    const total = Number(p.answered.split(' of ')[1].split(' ')[0]);
    if (complete) return { ...p, answered: `${total} of ${total} answered`, pct: 100 };
    if (nothing) return { ...p, answered: `0 of ${total} answered`, pct: 0 };
    return p;
  });

  const details: [string, string, boolean][] = [
    ['Project', sampleProject.name, false],
    ['Agency', sampleProject.agency, false],
    ['State', projectIncomplete ? missing : sampleProject.state, projectIncomplete],
    ['Units', projectIncomplete ? missing : String(sampleProject.units), projectIncomplete],
    ['Unit type', sampleProject.unitType, false],
    ['Stage', sampleProject.stage, false],
  ];

  return (
    <main className="wrap">
      <Stepper current={reviewStep} />

      <div className="stack gap-8">
        <span className="eyebrow">Step {reviewStep} of {reviewStep}</span>
        <h1 className="title">Review your answers</h1>
        <p className="lead">
          Check the project details and fill any gaps before you see results. You can still see results with gaps, but
          unanswered criteria score 0.
        </p>
      </div>

      {projectIncomplete && (
        <Notice
          tone="error"
          title="Results can’t be worked out yet: state and number of units are missing"
          actions={<Link href="/assess/project?state=validation" className="btn btn-secondary btn-sm">Add project details</Link>}
        >
          <p>The state sets the tariff and grid emission factor, and the number of units scales the results. Add both in Project details.</p>
        </Notice>
      )}

      <div className="split">
        <div className="split-main">
          {!complete && !nothing && (
            <section className="callout-warning stack gap-12">
              <div className="row items-center gap-8">
                <WarnIcon />
                <h2 className="card-title">{gaps.length} criteria not answered</h2>
              </div>
              <ul className="list-plain list-rows">
                {gaps.map((g) => (
                  <li key={g.id} className="row between items-center gap-8">
                    <span className="fs-base"><strong>{g.id}</strong> {g.title} <span className="amber-muted">· {g.pillar}</span></span>
                    <Link href={g.href} className="link-btn">Answer now</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {nothing && (
            <Notice
              tone="warning"
              title="No criteria answered yet"
              actions={<Link href="/assess/passive" className="btn btn-secondary btn-sm">Start with Passive architecture</Link>}
            >
              <p>Results would all be 0%. Answer at least one criterion in each pillar to get a useful pre-screen.</p>
            </Notice>
          )}

          {complete && (
            <Notice tone="success" title={`All ${totalCriteria} criteria answered`}>
              <p>Your answers are complete. Check the project details below, then see your results.</p>
            </Notice>
          )}

          <section className="card stack gap-8">
            <h2 className="card-title">Pillars</h2>
            {rows.map((p) => (
              <div key={p.key} className="progress-row">
                <span className="progress-row-name">{p.name}</span>
                <span className="text progress-row-count">{p.answered}</span>
                <div className="progress-row-bar">
                  <div className="bar bar-fill"><span style={{ width: `${p.pct}%` }} /></div>
                  <span className="progress-row-pct">{p.pct}%</span>
                </div>
                <Link href={`/assess/${p.key}`} className="link-btn">Edit</Link>
              </div>
            ))}
          </section>

          <section className="card stack gap-12">
            <div className="row between items-center gap-12">
              <h2 className="card-title">Project details</h2>
              <Link href="/assess/project" className="link-btn">Edit</Link>
            </div>
            <dl className="facts">
              {details.map(([k, v, isMissing]) => (
                <div key={k}>
                  <dt className="small">{k}</dt>
                  <dd>
                    {isMissing ? <span className="pill pill-red">Missing</span> : v}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="split-side">
          <div className="card stack gap-12">
            <span className="eyebrow">Completeness</span>
            <span className="stat stat-md">{answered} of {totalCriteria}</span>
            <span className="text">criteria answered</span>
            {projectIncomplete ? (
              <>
                <span className="btn btn-primary" role="link" aria-disabled="true">See results</span>
                <p className="small">Add the missing project details first.</p>
              </>
            ) : (
              <Link href="/results" className="btn btn-primary">See results</Link>
            )}
            <button type="button" className="btn btn-secondary">Export answers as JSON</button>
          </div>
          <p className="small">Sample answers shown. Criteria set {version}{status === 'draft' ? ' (draft)' : ''}.</p>
        </aside>
      </div>
    </main>
  );
}
