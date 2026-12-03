import type { Metadata } from 'next';
import ImportView from '@/components/ImportView';
import { messages } from '@/lib/i18n';

export const metadata: Metadata = {
  title: messages.importFlow.metaTitle,
};

/** Import JSON file (issues #5, #14, #18). The file is read and checked in the browser. */
export default function ImportPage() {
  return <ImportView />;
}
