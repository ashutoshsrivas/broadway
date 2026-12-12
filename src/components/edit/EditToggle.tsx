"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Check } from "lucide-react";
import { EDIT_COOKIE } from "@/lib/edit-cookie";

/**
 * The button that turns edit mode on, shown only to a signed-in admin.
 *
 * The cookie is set here and the page asked to re-render, rather than the
 * mode living in the browser alone: the marks have to be put on by the
 * server, which is also the only place that can check the cookie belongs to
 * somebody who may actually edit anything.
 */
export function EditToggle({ editing }: { editing: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [hidden, setHidden] = useState(false);

  const toggle = () => {
    const next = editing ? "0" : "1";
    // A year, so the shop is not asked again every session; turning it off
    // writes 0 rather than deleting, which is the same thing but survives a
    // stale copy of the cookie elsewhere in the browser.
    document.cookie = `${EDIT_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  };

  if (hidden) return null;

  return (
    <div className="edit-toggle">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={`edit-toggle-btn ${editing ? "is-on" : ""}`}
      >
        {editing ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
        {pending ? "One moment…" : editing ? "Done editing" : "Edit website"}
      </button>

      {editing && (
        <p className="edit-toggle-hint">
          Click any marked wording to change it.
          <button type="button" onClick={() => setHidden(true)} className="ml-2 underline">
            hide
          </button>
        </p>
      )}
    </div>
  );
}
