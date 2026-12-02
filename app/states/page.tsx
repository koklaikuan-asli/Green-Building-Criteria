import type { Metadata } from 'next';
import Link from 'next/link';
import { screenStates } from '@/lib/mockStates';
import TableScroll from '@/components/TableScroll';

export const metadata: Metadata = {
  title: 'Screen states · GreenAfford Criteria Checker (mockup)',
};

const stateCount = screenStates.reduce((n, s) => n + s.states.length, 0);

export default function StatesPage() {
  return (
    <main className="wrap page-tight">
      <div className="stack gap-8">
        <span className="eyebrow">Mockup · design review</span>
        <h1 className="title">Screen states</h1>
        <p className="lead">
          Every state each screen can be in, {stateCount} in all. Open one to see it, or use the “Mockup states” bar at the
          top of any screen. The wording and rules are in docs/states.md. Ticket #26 builds them on real data.
        </p>
      </div>

      {screenStates.map((screen) => (
        <section key={screen.id} className="card card-flush">
          <h2 className="card-title card-flush-title">{screen.name}</h2>
          <TableScroll label="Screen states">
            <table className="data data-md">
              <thead>
                <tr>
                  <th>State</th>
                  <th>When it shows</th>
                  <th><span className="sr-only">Link</span></th>
                </tr>
              </thead>
              <tbody>
                {screen.states.map((s) => {
                  const href = s.key === 'default' ? screen.path : `${screen.path}?state=${s.key}`;
                  return (
                    <tr key={s.key}>
                      <td className="fw-semibold">{s.label}</td>
                      <td className="muted">{s.description}</td>
                      <td className="text-right">
                        <Link href={href} className="link-btn">
                          Open<span className="sr-only">: {screen.name}, {s.label}</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        </section>
      ))}
    </main>
  );
}
