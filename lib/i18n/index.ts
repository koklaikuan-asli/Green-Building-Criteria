import { en, type Messages } from './en';

// The UI message catalog (issue #17). English only in the MVP; a Bahasa Malaysia catalog
// with the same keys can be added later and chosen here (ARCHITECTURE.md §8).

export type { Messages };

/** The catalog the UI reads its text from. */
export const messages: Messages = en;

/**
 * Fills the {name} placeholders in a message. A placeholder with no value is left as it
 * is, so a missing value shows up in review instead of disappearing.
 */
export function format(message: string, values: Readonly<Record<string, string | number>>): string {
  return message.replace(/\{(\w+)\}/g, (whole, key: string) => (Object.hasOwn(values, key) ? String(values[key]) : whole));
}

const dateFormat = new Intl.DateTimeFormat(messages.meta.locale, { day: 'numeric', month: 'short', year: 'numeric' });

/** An ISO date-time as a short date in the reader's time zone, e.g. "1 Dec 2026". */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dateFormat.format(d);
}
