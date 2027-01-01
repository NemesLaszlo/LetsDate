/** A field of a form, or a control that gets the errors from its field. */
interface WithErrors {
  errors(): readonly { message?: string }[];
}

/**
 * The text under a field. Browsers and the calendar add errors of their own that have no text and may come first, so the
 * first one with a text counts, and `otherwise` stands for a value that only they refuse.
 */
export function errorText(fields: readonly WithErrors[], otherwise: string): string {
  const errors = fields.flatMap((field) => field.errors());
  if (errors.length === 0) return '';
  return errors.find((error) => error.message)?.message ?? otherwise;
}
