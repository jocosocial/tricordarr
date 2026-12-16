/**
 * Parses pasted text as a sched.com session export (the JSON array returned by
 * `GET /api/session/export?format=json`). Only the outer shape is checked here; Swiftarr validates
 * the sessions themselves and answers 400 when they are unusable.
 *
 * @param text The pasted text.
 * @returns The sessions, or undefined when the text is not a JSON array.
 */
export const parseSchedSessionExport = (text: string): unknown[] | undefined => {
  try {
    const parsed: unknown = JSON.parse(text.trim());
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};
