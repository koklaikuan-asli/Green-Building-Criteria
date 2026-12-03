import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';
import type { PillarId } from '@/lib/schema';
import { BoltIcon, DropIcon, LayersIcon, SunIcon } from '@/components/Icons';
import HomeView from '@/components/HomeView';
import { Card } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import type { SearchParams } from '@/lib/mockStates';

const t = messages.home;

const pillarCardStyle: Record<PillarId, { Icon: typeof SunIcon; text: string }> = {
  passive: { Icon: SunIcon, text: t.pillarPassive },
  energy: { Icon: BoltIcon, text: t.pillarEnergy },
  water: { Icon: DropIcon, text: t.pillarWater },
  materials: { Icon: LayersIcon, text: t.pillarMaterials },
};

const pillarCards = currentCriteriaSet.pillars.map((p) => ({
  ...pillarCardStyle[p.id],
  name: p.name,
  count: currentCriteriaSet.criteria.filter((c) => c.pillar === p.id).length,
}));

/** Home (issue #18): start or resume an assessment. Drafts are read in the browser. */
export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const imported = (await searchParams).imported;
  return (
    <main className="wrap page-roomy">
      <HomeView importedId={typeof imported === 'string' ? imported : null} />

      <section className="stack gap-16">
        <h2 className="section-title">{t.pillarsTitle}</h2>
        <div className="grid-cards">
          {pillarCards.map(({ Icon, name, text, count }) => (
            <Card key={name} className="stack gap-8">
              <Icon />
              <h3 className="card-title">{name}</h3>
              <p className="text">{text}</p>
              <span className="small">{format(t.pillarCount, { n: count })}</span>
            </Card>
          ))}
        </div>
      </section>

      <p className="small">
        {t.footer} <Link href="/methodology">{t.footerLink}</Link>
      </p>
    </main>
  );
}
