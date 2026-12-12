import { cookies } from "next/headers";
import { isAdmin } from "@/lib/auth";
import { EDIT_COOKIE } from "@/lib/edit-cookie";

/**
 * "Edit website" mode: the storefront as the shop sees it, with every piece
 * of editable wording marked and clickable.
 *
 * The switch is a cookie rather than a query string so it survives every link
 * the shop follows — they turn it on once and edit their way around the site,
 * instead of losing edit mode the moment they click through to another page.
 *
 * It is checked against the session on the server every time. A cookie is
 * something anyone can set by hand; it decides only whether we *ask* whether
 * this is an admin, and the answer to that question is what actually turns
 * the mode on.
 */
export { EDIT_COOKIE };

export type EditState = {
  /** Signed in as an admin: show the "Edit website" button. */
  admin: boolean;
  /** Edit mode is actually on: mark the wording and let it be clicked. */
  editing: boolean;
};

export async function getEditState(): Promise<EditState> {
  const jar = await cookies();

  // Anonymous traffic is the overwhelming majority and must not pay for a
  // session lookup on every page. No session cookie, no question asked.
  const hasSession = jar.getAll().some((c) => c.name.includes("session-token"));
  if (!hasSession) return { admin: false, editing: false };

  const admin = await isAdmin();
  return { admin, editing: admin && jar.get(EDIT_COOKIE)?.value === "1" };
}
