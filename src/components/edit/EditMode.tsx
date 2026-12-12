"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { COPY_GROUPS, type CopyField } from "@/lib/page-copy";
import { EXTRA_EDIT_FIELDS } from "@/lib/edit-fields";
import { EditOverlay } from "@/components/edit/EditOverlay";
import { CopyEditor } from "@/components/edit/CopyEditor";
import { EditToggle } from "@/components/edit/EditToggle";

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

/**
 * Every editable field, flattened and looked up by key: the page-copy
 * registry, plus the settings-backed wording that has its own screen in the
 * admin panel but should still be clickable on the page.
 */
const FIELDS: Record<string, CopyField & { group: string; where: string }> = Object.fromEntries([
  ...COPY_GROUPS.flatMap((g) =>
    g.fields.map((f) => [f.key, { ...f, group: g.title, where: g.where }] as const)
  ),
  ...EXTRA_EDIT_FIELDS.map(
    (f) => [f.key, { ...f, group: "The shop's details", where: "" }] as const
  ),
]);

type Open = { keys: string[]; label?: string } | null;

type Ctx = {
  editing: boolean;
  open: (keys: string[], label?: string) => void;
};

const EditContext = createContext<Ctx>({ editing: false, open: () => {} });

export function useEditMode() {
  return useContext(EditContext);
}

export function EditMode({
  admin,
  editing,
  children,
}: {
  admin: boolean;
  editing: boolean;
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
      {children}
      {admin && <EditToggle editing={editing} />}
      {editing && <EditOverlay onOpen={open} busy={openSpot !== null} />}
      {editing && openSpot && (
        <CopyEditor
          // Remounts when another block is picked, and again when the
          // current wording arrives, which is what seeds the boxes.
          key={`${openSpot.keys.join(",")}|${values ? "ready" : "loading"}`}
          fields={openSpot.keys.map((k) => FIELDS[k]).filter(Boolean)}
          label={openSpot.label}
          values={values}
          onSave={save}
          onClose={() => setOpenSpot(null)}
        />
      )}
    </EditContext.Provider>
  );
}
