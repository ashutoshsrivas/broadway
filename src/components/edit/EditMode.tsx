"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { EditContext } from "@/components/edit/edit-context";
import { TextProvider } from "@/components/edit/T";

// Loaded only once somebody is actually editing. A shopper downloads none of
// it -- which matters, because every label on the site now reaches into this
// module's context and would otherwise drag the whole editor along with it.
const EditOverlay = dynamic(() =>
  import("@/components/edit/EditOverlay").then((m) => m.EditOverlay)
);
const CopyEditor = dynamic(() =>
  import("@/components/edit/CopyEditor").then((m) => m.CopyEditor)
);
const EditToggle = dynamic(() =>
  import("@/components/edit/EditToggle").then((m) => m.EditToggle)
);

/**
 * The shared state behind "Edit website".
 *
 * One provider holds three things: whether the mode is on, what the shop has
 * written for every editable field, and which block is currently open in the
 * editor. Everything else — the pencils, the panel, the button — reads from
 * here, so there is one source of truth about what is being edited and no way
 * for two parts of the screen to disagree.
 *
 * The values are fetched once when the mode turns on rather than shipped with
 * every page, so a shopper's page carries none of this.
 */

type Open = { keys: string[]; label?: string } | null;

export function EditMode({
  admin,
  editing,
  overrides,
  children,
}: {
  admin: boolean;
  editing: boolean;
  /** The labels the shop has rewritten. Empty for a site nobody has edited. */
  overrides: Record<string, string>;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [openSpot, setOpenSpot] = useState<Open>(null);
  const [values, setValues] = useState<Record<string, string> | null>(null);

  // Fetched once per switch-on. Null means "not loaded yet", which the editor
  // shows as a loading line rather than as empty boxes — an empty box here
  // would read as "there is no wording", and saving it would be destructive.
  useEffect(() => {
    if (!editing || values) return;
    let live = true;
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (live) setValues((data?.settings ?? {}) as Record<string, string>);
      })
      .catch(() => {
        if (live) setValues({});
      });
    return () => {
      live = false;
    };
  }, [editing, values]);

  const open = useCallback((keys: string[], label?: string) => {
    setOpenSpot({ keys, label });
  }, []);

  // Written straight into the local cache as well as the database, so the
  // panel reopens showing what was just saved even before the page has been
  // re-rendered by the server.
  const save = useCallback(
    async (next: Record<string, string>) => {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error("save failed");
      setValues((v) => ({ ...(v ?? {}), ...next }));
      router.refresh();
    },
    [router]
  );

  const ctx = useMemo(() => ({ editing, open }), [editing, open]);

  return (
    <EditContext.Provider value={ctx}>
      <TextProvider overrides={overrides}>{children}</TextProvider>
      {admin && <EditToggle editing={editing} />}
      {editing && <EditOverlay onOpen={open} busy={openSpot !== null} />}
      {editing && openSpot && (
        <CopyEditor
          // Remounts when another block is picked, and again when the
          // current wording arrives, which is what seeds the boxes.
          key={`${openSpot.keys.join(",")}|${values ? "ready" : "loading"}`}
          keys={openSpot.keys}
          label={openSpot.label}
          values={values}
          onSave={save}
          onClose={() => setOpenSpot(null)}
        />
      )}
    </EditContext.Provider>
  );
}
