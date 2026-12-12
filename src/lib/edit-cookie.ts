/**
 * The name of the "edit website" cookie, on its own so that both halves can
 * have it: the server reads it through next/headers, and the button in the
 * browser writes it. Keeping it in lib/edit-mode would drag next/headers into
 * the browser bundle, which is a build error rather than a matter of taste.
 */
export const EDIT_COOKIE = "bo_edit";
