import type { Metadata } from 'next';
import Link from 'next/link';
import { LockIcon } from '@/components/Icons';
import { ButtonLink, Callout, Card } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Your data stays in this browser · GreenAfford Criteria Checker (mockup)',
};

// Explainer for where drafts are kept and how they can be lost (issue #5, ARCHITECTURE.md ADR-01).
export default function YourDataPage() {
  return (
    <main className="wrap layout-toc">
      <nav aria-label="On this page" className="toc">
        <span className="toc-title">On this page</span>
        <a href="#where">Where your work is kept</a>
        <a href="#lost">What removes your drafts</a>
        <a href="#cleared">If your drafts are gone</a>
        <a href="#keep">Keep a copy</a>
        <a href="#move">Move or share an assessment</a>
        <a href="#shared">Shared computers</a>
      </nav>

      <div className="toc-content">
        <div className="stack gap-8">
          <h1 className="title">Your data stays in this browser</h1>
          <p className="lead lead-lg">
            GACC has no accounts and no database. Your assessments are saved in this browser on this device, and nowhere
            else unless you export them.
          </p>
        </div>

        <Card as="section" id="where" padding="lg" className="stack gap-12">
          <h2 className="section-title">Where your work is kept</h2>
          <p className="text">
            Each change is saved automatically in this browser’s storage for this site. That includes the project details
            (name, agency, state, units, unit type, floor area, household size and stage), your answers, and the criteria
            set they were scored against.
          </p>
          <p className="text">
            Opening GACC loads the page from its web host, like any website. Your assessments are never sent with it:
            they don’t leave this browser unless you export a file. GACC doesn’t ask for anything that identifies a
            household.
          </p>
        </Card>

        <Card as="section" id="lost" padding="lg" className="stack gap-12">
          <h2 className="section-title">What removes your drafts</h2>
          <p className="text">Your drafts are lost, or can’t be seen, if:</p>
          <ul className="text list stack gap-8">
            <li>you clear browsing data and include cookies and site data</li>
            <li>you close a private or incognito window (nothing in it is kept)</li>
            <li>you open GACC in another browser, browser profile or device, which has its own separate storage</li>
            <li>the browser is reset or reinstalled, or a clean-up tool removes site data</li>
            <li>
              you use Safari and don’t open GACC for 7 days of browsing: Safari can remove data for sites you haven’t
              visited in that time
            </li>
          </ul>
          <p className="text">
            If this browser’s storage fills up, new changes can’t be saved. GACC tells you when that happens, and you can
            export your work before you leave the page.
          </p>
        </Card>

        <Card as="section" id="cleared" padding="lg" className="stack gap-12">
          <h2 className="section-title">If your drafts are gone</h2>
          <p className="text">
            The Assessments page shows “No draft assessments yet”. GACC keeps no other copy, so it can’t bring them back.
          </p>
          <p className="text">
            If you exported an assessment as a JSON file, import that file to carry on from where the export was made.
            Changes made after the export are not in the file.
          </p>
          <ButtonLink href="/import" small className="self-start">Import JSON file</ButtonLink>
        </Card>

        <Card as="section" id="keep" padding="lg" className="stack gap-12">
          <h2 className="section-title">Keep a copy</h2>
          <p className="text">
            Use <strong>Export JSON</strong> on the results screens to save the assessment as a file on your device. Export
            again after you make changes, and keep the file somewhere backed up, such as your organisation’s shared drive.
          </p>
        </Card>

        <Card as="section" id="move" padding="lg" className="stack gap-12">
          <h2 className="section-title">Move or share an assessment</h2>
          <p className="text">
            Export the JSON file, send it the way you usually share files, and import it in the other browser. The
            person who imports it gets their own copy: changes on one side don’t reach the other, so agree who updates
            it.
          </p>
        </Card>

        <Card as="section" id="shared" padding="lg" className="stack gap-12">
          <h2 className="section-title">Shared computers</h2>
          <p className="text">
            Anyone who uses the same browser profile on this computer can open your drafts. On a shared computer, export
            what you need, then delete your drafts from the Assessments page.
          </p>
        </Card>

        <Callout icon={<LockIcon />}>
          <p className="text">
            Saving to an account or an agency database is planned for a later version. Until then, the exported file is
            your backup. <Link href="/">Back to Assessments</Link>
          </p>
        </Callout>
      </div>
    </main>
  );
}
