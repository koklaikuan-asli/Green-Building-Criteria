import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';

// Project details, one step per pillar in the criteria set, then Review.
const steps = [
  { label: 'Project', href: '/assess/project' },
  ...currentCriteriaSet.pillars.map((p) => ({ label: p.shortName, href: `/assess/${p.id}` })),
  { label: 'Review', href: '/assess/review' },
].map((s, i) => ({ ...s, n: i + 1 }));

/** Number of the Review step, the last one. */
export const reviewStep = steps.length;

export default function Stepper({ current }: { current: number }) {
  return (
    <nav aria-label="Assessment steps">
      <ol className="stepper">
        {steps.map((s) => (
          <li key={s.n}>
            <Link
              href={s.href}
              className={s.n < current ? 'done' : undefined}
              aria-current={s.n === current ? 'step' : undefined}
            >
              {s.n}<span className="stepper-label"> · {s.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
