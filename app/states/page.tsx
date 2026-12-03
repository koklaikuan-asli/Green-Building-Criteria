import type { Metadata } from 'next';
import Link from 'next/link';
import { screenStates } from '@/lib/mockStates';
import { Card, DataTable } from '@/components/ui';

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
          top of any screen. The wording and rules are in docs/states.md. Every other screen shows its states from real drafts.
        </p>
      </div>

      {screenStates.map((screen) => (
        <Card as="section" key={screen.id} padding="flush">
          <h2 className="card-title card-flush-title">{screen.name}</h2>
          <DataTable label={`${screen.name} states`} minWidth="md">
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
          </DataTable>
        </Card>
      ))}
    </main>
  );
}
