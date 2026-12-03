'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import type { z } from 'zod';
import ConfirmDialog from '@/components/ConfirmDialog';
import { LockIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import SaveStatus from '@/components/SaveStatus';
import Stepper, { reviewStepOf } from '@/components/Stepper';
import { Button, ButtonLink, Callout, Card, FormField, fieldProps } from '@/components/ui';
import { numberFromInput, projectFields, textFromInput, toProjectDraft, type ProjectField } from '@/lib/assessment';
import { useAssessment } from '@/lib/assessment/useAssessment';
import { format, messages } from '@/lib/i18n';
import type { StorageErrorKind } from '@/lib/persistence';
import { useStorage } from '@/lib/persistence/StorageProvider';
import { stepHref } from '@/lib/routes';
import {
  agencies,
  developmentStageLabels,
  developmentStages,
  malaysianStates,
  projectDetailsSchema,
  projectLimits,
  unitTypeLabels,
  unitTypes,
  type Assessment,
  type CriteriaSet,
  type ProjectDetails,
} from '@/lib/schema';
import { downloadExport } from '@/lib/transfer/download';

// Project details (issue #19): the draft's project details, saved as the user types
// (#9 autosave) and checked with the project schema (#6) through React Hook Form.
// States are in docs/states.md, "Project details".

const t = messages.projectForm;

type FormInput = z.input<typeof projectDetailsSchema>;

/** Input IDs, kept from the mockup so links in the error summary stay the same. */
const inputId: Record<ProjectField, string> = {
  name: 'pname',
  agency: 'agency',
  state: 'state',
  units: 'units',
  unitType: 'utype',
  floorAreaM2: 'area',
  householdSize: 'hh',
  stage: 'stage',
};

const SUMMARY_ID = 'error-summary';

/** Shell for the screen: title, and the step bar once the draft is open. */
function Frame({ assessment, set, children, save }: { assessment?: Assessment; set?: CriteriaSet; children: React.ReactNode; save?: React.ReactNode }) {
  return (
    <main className="wrap">
      {assessment && <Stepper assessment={assessment} current={1} linkDraft />}
      <div className="row between items-end gap-12">
        <div className="stack gap-8">
          {assessment && set && <span className="eyebrow">{format(t.eyebrow, { total: reviewStepOf(assessment) })}</span>}
          <h1 className="title">{t.title}</h1>
          <p className="lead">{t.lead}</p>
        </div>
        {save}
      </div>
      {children}
    </main>
  );
}

function CantOpen({ title, body }: { title: string; body: string }) {
  return (
    <Frame>
      <Notice tone="error" title={title} actions={<ButtonLink href="/" small>{t.toAssessments}</ButtonLink>}>
        <p>{body}</p>
      </Notice>
    </Frame>
  );
}

/** `draftId` comes from ?draft=; `isNew` from ?new=1, set when Home has just started it. */
export default function ProjectForm({ draftId, isNew }: { draftId: string | null; isNew: boolean }) {
  if (!draftId) return <CantOpen title={t.noDraftTitle} body={t.noDraftBody} />;
  return <OpenDraft draftId={draftId} isNew={isNew} />;
}

function OpenDraft({ draftId, isNew }: { draftId: string; isNew: boolean }) {
  const session = useAssessment(draftId);
  const { state } = session;

  if (state.status === 'loading') {
    return (
      <Frame>
        <p className="text" role="status">{t.loading}</p>
      </Frame>
    );
  }
  if (state.status === 'missing') return <CantOpen title={t.missingTitle} body={t.missingBody} />;
  if (state.status === 'damaged') return <CantOpen title={t.damagedTitle} body={t.damagedBody} />;
  if (state.status === 'load-failed') {
    return state.error === 'unavailable'
      ? <CantOpen title={t.blockedTitle} body={t.blockedBody} />
      : <CantOpen title={t.loadFailedTitle} body={t.loadFailedBody} />;
  }
  // Keyed by draft, so the form's starting values are read once per draft.
  return <Form key={state.assessment.id} session={session} isNew={isNew} />;
}

type Session = ReturnType<typeof useAssessment>;
type Ready = Extract<Session['state'], { status: 'ready' }>;

const saveFailedText = (error: StorageErrorKind | null) =>
  error === 'full' ? t.saveFailedFull : error === 'unavailable' ? t.saveFailedBlocked : t.saveFailedOther;

function Form({ session, isNew }: { session: Session; isNew: boolean }) {
  const state = session.state as Ready;
  const { assessment, criteriaSet } = state;
  const { setProject, saveNow, retrySave } = session;
  const router = useRouter();
  const adapter = useStorage();
  const [dialog, setDialog] = useState<null | 'discard' | 'leave'>(null);
  const [leaving, setLeaving] = useState(false);
  const firstPillar = criteriaSet.pillars[0];

  const form = useForm<FormInput, unknown, ProjectDetails>({
    resolver: zodResolver(projectDetailsSchema),
    defaultValues: assessment.project as Partial<FormInput>,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    shouldFocusError: false,
  });
  const { register, handleSubmit, formState, subscribe } = form;

  // Autosave: every change goes to the draft (DraftSession waits for a pause before saving).
  // A field that is cleared is removed from the draft.
  useEffect(
    () => subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        const draft = toProjectDraft(values);
        setProject(Object.fromEntries(projectFields.map((f) => [f, draft[f]])));
      },
    }),
    [subscribe, setProject],
  );

  const errors = formState.errors as FieldErrors<FormInput>;
  const errorOf = (f: ProjectField) => errors[f]?.message ?? null;
  const problems = projectFields.filter((f) => errors[f]?.message);
  const showSummary = formState.isSubmitted && problems.length > 0;

  /** Saves now; false (and the save notice stays) if it couldn't. */
  const saved = async () => {
    const after = await saveNow();
    return after.status === 'ready' && after.save !== 'failed';
  };

  const onNext = handleSubmit(
    async () => {
      if (await saved()) router.push(stepHref(firstPillar.id, assessment.id));
    },
    () => {
      // Errors: stay, and move focus to the summary once it renders.
      requestAnimationFrame(() => document.getElementById(SUMMARY_ID)?.focus());
    },
  );

  const onCancel = () => {
    if (state.save === 'failed') return setDialog('leave');
    if (isNew) return setDialog('discard');
    void keepAsDraft();
  };

  /** Saves and goes to Assessments; asks first if the save fails. */
  async function keepAsDraft() {
    setLeaving(true);
    if (await saved()) router.push('/');
    else {
      setLeaving(false);
      setDialog('leave');
    }
  }

  const discard = async () => {
    setLeaving(true);
    // Save first so nothing is still waiting to be written, then delete it.
    await saveNow();
    try {
      await adapter.delete(assessment.id);
      router.push('/');
    } catch {
      setLeaving(false);
      setDialog(null);
    }
  };

  const closeDialog = () => setDialog(null);
  const exportJson = () => downloadExport(assessment);

  return (
    <Frame assessment={assessment} set={criteriaSet} save={<SaveStatus state={state.save} />}>
      {state.save === 'failed' && (
        <Notice
          tone="error"
          title={t.saveFailedTitle}
          actions={<>
            <Button small onClick={() => void retrySave()}>{t.tryAgain}</Button>
            <Button small onClick={exportJson}>{t.exportJson}</Button>
          </>}
        >
          <p>{saveFailedText(state.saveError)}</p>
        </Notice>
      )}

      {showSummary && (
        <div id={SUMMARY_ID} tabIndex={-1} className="content-target">
          <Notice tone="error" title={problems.length === 1 ? t.summaryOne : format(t.summaryMany, { n: problems.length })}>
            <ul className="link-list">
              {problems.map((f) => <li key={f}><a href={`#${inputId[f]}`}>{errorOf(f)}</a></li>)}
            </ul>
          </Notice>
        </div>
      )}

      <div className="split">
        <Card as="form" className="form-card form-grid" noValidate onSubmit={onNext}>
          <FormField id={inputId.name} label={t.name} error={errorOf('name')} full>
            <input type="text" maxLength={200} placeholder={t.namePlaceholder} required {...fieldProps(inputId.name, errorOf('name'))}
              {...register('name', { setValueAs: textFromInput })} />
          </FormField>
          <FormField id={inputId.agency} label={t.agency} error={errorOf('agency')}>
            <select required {...fieldProps(inputId.agency, errorOf('agency'))} {...register('agency', { setValueAs: textFromInput })}>
              <option value="">{t.agencyChoose}</option>
              {agencies.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </FormField>
          <FormField id={inputId.state} label={t.state} error={errorOf('state')}>
            <select required {...fieldProps(inputId.state, errorOf('state'))} {...register('state', { setValueAs: textFromInput })}>
              <option value="">{t.stateChoose}</option>
              {malaysianStates.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField id={inputId.units} label={t.units} error={errorOf('units')}>
            <input type="number" inputMode="numeric" min={projectLimits.units.min} max={projectLimits.units.max} step={1} placeholder={t.unitsPlaceholder} required
              {...fieldProps(inputId.units, errorOf('units'))} {...register('units', { setValueAs: numberFromInput })} />
          </FormField>
          <FormField id={inputId.unitType} label={t.unitType} error={errorOf('unitType')}>
            <select required {...fieldProps(inputId.unitType, errorOf('unitType'))} {...register('unitType', { setValueAs: textFromInput })}>
              <option value="">{t.unitTypeChoose}</option>
              {unitTypes.map((u) => <option key={u} value={u}>{unitTypeLabels[u]}</option>)}
            </select>
          </FormField>
          <FormField id={inputId.floorAreaM2} label={t.floorArea} error={errorOf('floorAreaM2')}>
            <input type="number" inputMode="decimal" min={projectLimits.floorAreaM2.min} max={projectLimits.floorAreaM2.max} step="any" placeholder={t.floorAreaPlaceholder} required
              {...fieldProps(inputId.floorAreaM2, errorOf('floorAreaM2'))} {...register('floorAreaM2', { setValueAs: numberFromInput })} />
          </FormField>
          <FormField id={inputId.householdSize} label={t.householdSize} error={errorOf('householdSize')}>
            <input type="number" inputMode="decimal" min={projectLimits.householdSize.min} max={projectLimits.householdSize.max} step={0.1} placeholder={t.householdSizePlaceholder}
              {...fieldProps(inputId.householdSize, errorOf('householdSize'))} {...register('householdSize', { setValueAs: numberFromInput })} />
          </FormField>
          <FormField id={inputId.stage} label={t.stage} error={errorOf('stage')}>
            <select {...fieldProps(inputId.stage, errorOf('stage'))} {...register('stage', { setValueAs: textFromInput })}>
              <option value="">{t.stageChoose}</option>
              {developmentStages.map((s) => <option key={s} value={s}>{developmentStageLabels[s]}</option>)}
            </select>
          </FormField>
          <p className="small full field">{t.requiredNote}</p>
          <div className="form-actions">
            <Button onClick={onCancel} disabled={leaving}>{t.cancel}</Button>
            <Button type="submit" variant="primary" disabled={leaving || formState.isSubmitting}>
              {format(t.next, { pillar: firstPillar.name })}
            </Button>
          </div>
        </Card>

        <aside className="split-side">
          <Card className="stack gap-12">
            <h2 className="subheading">{t.whyTitle}</h2>
            <ul className="text list stack gap-8">
              <li><strong>{t.whyStateLabel}</strong> {t.whyState}</li>
              <li><strong>{t.whyUnitTypeLabel}</strong> {t.whyUnitType}</li>
              <li><strong>{t.whyUnitsLabel}</strong> {t.whyUnits}</li>
            </ul>
          </Card>
          <Callout icon={<LockIcon />}>
            <p className="text">{t.savedNote}</p>
          </Callout>
        </aside>
      </div>

      {dialog === 'discard' && (
        <ConfirmDialog
          title={t.discardTitle}
          onClose={closeDialog}
          actions={<>
            <Button onClick={closeDialog} data-autofocus>{t.keepEditing}</Button>
            <Button onClick={() => void keepAsDraft()} disabled={leaving}>{t.keepDraft}</Button>
            <Button variant="danger" onClick={() => void discard()} disabled={leaving}>{t.discard}</Button>
          </>}
        >
          <p className="text">{t.discardBody}</p>
          <p className="text">{t.discardHint}</p>
        </ConfirmDialog>
      )}

      {dialog === 'leave' && (
        <ConfirmDialog
          title={t.leaveTitle}
          onClose={closeDialog}
          actions={<>
            <Button onClick={closeDialog} data-autofocus>{t.stay}</Button>
            <Button onClick={exportJson}>{t.exportJson}</Button>
            <ButtonLink href="/" variant="danger">{t.leave}</ButtonLink>
          </>}
        >
          <p className="text">{t.leaveBody}</p>
          <p className="text">{t.leaveHint}</p>
        </ConfirmDialog>
      )}
    </Frame>
  );
}
