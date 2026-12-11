"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

/**
 * Copy a frame and open the copy.
 *
 * Lands on the new product's own screen rather than returning to the list,
 * because the only reason to duplicate something is to change it, and the
 * copy is a DRAFT until you say otherwise.
 */
export function DuplicateProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    const res = await fetch(`/api/admin/products/${id}/duplicate`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok || !data.id) {
      toast.error(data.error ?? "Could not duplicate.");
      return;
    }
    toast.success(`Copied “${name}” — the copy is a draft`);
    router.push(`/admin/products/${data.id}`);
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      className="label text-ink-muted hover:text-ink disabled:opacity-50"
    >
      {busy ? "Copying…" : "Duplicate"}
    </button>
  );
}
