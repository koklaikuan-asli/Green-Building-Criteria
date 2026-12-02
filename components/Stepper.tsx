import Link from 'next/link';

const steps = [
  { n: 1, label: 'Project', href: '/assess/project' },
  { n: 2, label: 'Passive', href: '/assess/passive' },
  { n: 3, label: 'Energy', href: '/assess/energy' },
  { n: 4, label: 'Water', href: '/assess/water' },
  { n: 5, label: 'Materials', href: '/assess/materials' },
  { n: 6, label: 'Review', href: '/assess/review' },
];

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
              {s.n} · {s.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
