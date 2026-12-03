import Link from 'next/link';
import { criteriaSetFor, stepsOf, type StepStatus } from '@/lib/assessment';
import { format, messages } from '@/lib/i18n';
import { stepHref } from '@/lib/routes';
import type { Assessment } from '@/lib/schema';

// The step bar (issue #17): Project details, one step per pillar, then Review. Each step
// shows the draft's real progress from stepsOf(), which uses progressOf() (#9): done,
// partly answered or not started. The current step has aria-current="step".

const t = messages.stepper;

const statusText: Record<StepStatus, string> = {
  done: t.done,
  'in-progress': t.inProgress,
  'not-started': t.notStarted,
};

const statusClass: Record<StepStatus, string | undefined> = {
  done: 'done',
  'in-progress': 'started',
  'not-started': undefined,
};

/** Number of the Review step, the last one, for a draft's criteria set. */
export function reviewStepOf(assessment: Pick<Assessment, 'criteriaSetVersion'>) {
  return criteriaSetFor(assessment.criteriaSetVersion).pillars.length + 2;
}

export default function Stepper({
  assessment,
  current,
  linkDraft = false,
}: {
  assessment: Assessment;
  /** 1-based. */
  current: number;
  /** Link the steps to this draft (?draft=<id>). Mockup screens showing the sample leave it off. */
  linkDraft?: boolean;
}) {
  const set = criteriaSetFor(assessment.criteriaSetVersion);
  const steps = stepsOf(assessment, set);
  const labelOf = (id: string, kind: string) =>
    kind === 'project' ? t.project : kind === 'review' ? t.review : (set.pillars.find((p) => p.id === id)?.shortName ?? id);

  return (
    <nav aria-label={t.nav}>
      <ol className="stepper">
        {steps.map((s) => {
          const label = labelOf(s.id, s.kind);
          const isCurrent = s.n === current;
          return (
            <li key={s.id}>
              <Link
                href={linkDraft ? stepHref(s.id, assessment.id) : `/assess/${s.id}`}
                className={statusClass[s.status]}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={format(isCurrent ? t.stepNameCurrent : t.stepName, { n: s.n, label, status: statusText[s.status] })}
              >
                {s.n}<span className="stepper-label"> · {label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
