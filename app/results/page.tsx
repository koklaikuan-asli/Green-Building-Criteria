import ResultsHeader from '@/components/ResultsHeader';
import Notice from '@/components/Notice';
import { currentCriteriaSet } from '@/config/criteria';
import { gains, pillarResults } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';
import { Badge, ButtonLink, Card, DataTable, ProgressBar } from '@/components/ui';

const overall = 57;
const unanswered = 4;
const totalCriteria = currentCriteriaSet.criteria.length;

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('scorecard', (await searchParams).state);

  if (state === 'unreadable') {
    return (
      <main className="wrap page-tight">
        <h1 className="title">Pre-screening results</h1>
        <Notice
          tone="error"
          title="This draft can’t be read, so there are no results to show"
          actions={<>
            <ButtonLink href="/" small>Back to Assessments</ButtonLink>
            <ButtonLink href="/import" small>Import JSON file</ButtonLink>
          </>}
        >
          <p>
            Its saved data in this browser is damaged or incomplete. If you exported this assessment as JSON, import it
            again. Otherwise start a new assessment.
          </p>
        </Notice>
      </main>
    );
  }

  const complete = state === 'complete';

  return (
    <main className="wrap page-tight">
      <ResultsHeader active="scorecard" />

      {!complete && (
        <Notice
          tone="warning"
          title={`${unanswered} of ${totalCriteria} criteria not answered, so this score may be too low`}
          actions={<ButtonLink href="/assess/review" small>Answer the missing criteria</ButtonLink>}
        >
          <p>Unanswered criteria score 0. Answering them can raise the overall score by up to 21 points.</p>
        </Notice>
      )}

      <div className="split items-stretch">
        <Card as="section" padding="lg" className="split-side split-side-wide">
          <span className="eyebrow">Overall score</span>
          <div className="row items-baseline gap-12">
            <span className="stat stat-xl">{overall}%</span>
            <Badge tone="amber" large>Emerging</Badge>
          </div>
          <div className="stack gap-8">
            <div className="band-scale">
              <div /><div /><div /><div />
              <span className="band-marker" style={{ left: `${overall}%` }} />
            </div>
            <div className="band-labels"><span>Not ready</span><span>Emerging</span><span>Good</span><span>Strong</span></div>
          </div>
          <p className="text">
            Weighted across the four pillars (draft weights, 25% each).{' '}
            {complete ? `All ${totalCriteria} criteria answered.` : `${unanswered} of ${totalCriteria} criteria were not answered and scored 0.`}
          </p>
          <p className="small divider-top">
            Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating.
          </p>
        </Card>

        <Card as="section" padding="lg" className="split-main">
          <h2 className="card-title">Score by pillar</h2>
          {pillarResults.map((p) => (
            <div key={p.key} className="stack gap-8">
              <div className="row between gap-12 fs-base">
                <span className="fw-semibold">{p.name}</span>
                <span className="muted">{p.points} · <strong className="ink">{p.pct}%</strong></span>
              </div>
              <ProgressBar percent={p.pct} size="lg" label={p.name} />
            </div>
          ))}
        </Card>
      </div>

      <Card as="section" padding="lg" className="stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 className="card-title">Where to gain points</h2>
          <span className="small">Sorted by gain to the overall score</span>
        </div>
        <DataTable label="Where to gain points" minWidth="md" flush boxClassName="only-wide">
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Pillar</th>
              <th>Now</th>
              <th className="num">Overall gain if maxed</th>
            </tr>
          </thead>
          <tbody>
            {gains.map((g) => (
              <tr key={g.id}>
                <td><strong>{g.id}</strong> {g.title}</td>
                <td className="muted">{g.pillar}</td>
                <td className="muted">{g.now}</td>
                <td className="num positive">{g.gain}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <ul className="list-plain item-list only-narrow" aria-label="Where to gain points">
          {gains.map((g) => (
            <li key={g.id}>
              <div className="item-head">
                <span className="item-title"><strong>{g.id}</strong> {g.title}</span>
                <span className="positive">{g.gain}</span>
              </div>
              <p className="item-meta">{g.pillar} · Now: {g.now}</p>
            </li>
          ))}
        </ul>
        <ButtonLink href={complete ? '/results/criteria?state=complete' : '/results/criteria'} small className="self-start">
          Show all {totalCriteria} criteria
        </ButtonLink>
      </Card>

      <ButtonLink href="/results/impact" variant="primary" className="self-end">Next: Impact estimate</ButtonLink>
    </main>
  );
}
