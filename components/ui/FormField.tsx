import type { ReactNode } from 'react';

// A form field: label, control and error message (docs/design-system.md, docs/states.md rule 5).
// The control is passed as children and must have id={id}; fieldProps() gives it the
// aria-invalid and aria-describedby that point at the error.

export function fieldErrorId(id: string) {
  return `${id}-error`;
}

/** Props for the control inside a FormField: marks it invalid and links it to its error. */
export function fieldProps(id: string, error?: string | null) {
  return error ? { id, 'aria-invalid': true as const, 'aria-describedby': fieldErrorId(id) } : { id };
}

export default function FormField({
  id,
  label,
  error,
  full,
  children,
}: {
  id: string;
  label: ReactNode;
  error?: string | null;
  /** Take the whole row of the form grid. */
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={full ? 'field full' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <p id={fieldErrorId(id)} className="field-error">{error}</p>}
    </div>
  );
}
