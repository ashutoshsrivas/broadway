"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, ArrowRightLeft, Check, X } from "lucide-react";
import { NumberField } from "@/components/admin/NumberField";

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  isBoExclusive: boolean;
  showOnHome: boolean;
  showInMenu: boolean;
  gstPercent: number | null;
  productCount: number;
};

/**
 * Departments, with the three things the shop changes about them: whether the
 * whole department is BO Exclusive, whether it gets a box on the homepage,
 * and the GST it is charged at.
 *
 * Each control saves on change rather than behind a form button — this screen
 * is a set of switches, and a Save button on a screen of switches is one more
 * thing to forget.
 */
export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(categories);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  /** Which row is being renamed, and what it has been typed to so far. */
  const [renaming, setRenaming] = useState<{ id: string; value: string } | null>(null);
  /** Which row is having its products moved, and where to. */
  const [moving, setMoving] = useState<{ id: string; toId: string } | null>(null);

  const patch = async (id: string, data: Partial<CategoryRow>) => {
    setRows((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      toast.error("Could not save that change.");
      router.refresh();
      return;
    }
    router.refresh();
  };

  const rename = async () => {
    if (!renaming) return;
    const value = renaming.value.trim();
    const row = rows.find((c) => c.id === renaming.id);
    setRenaming(null);
    if (!value || !row || value === row.name) return;
    await patch(row.id, { name: value });
    toast.success("Renamed");
  };

  const move = async () => {
    if (!moving) return;
    const from = rows.find((c) => c.id === moving.id);
    const to = rows.find((c) => c.id === moving.toId);
    if (!from || !to) return;

    setBusy(true);
    const res = await fetch(`/api/admin/categories/${from.id}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toId: to.id }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      toast.error(data.error ?? "Could not move those products.");
      return;
    }
    setMoving(null);
    toast.success(`${data.moved} moved to ${data.to}`);
    router.refresh();
  };

  const remove = async (row: CategoryRow) => {
    // Named in the question, and the product count with it. "Delete this
    // category?" is a question nobody can answer wrongly enough to be
    // careful about; naming it is what makes somebody read the dialog.
    const warning =
      row.productCount > 0
        ? `"${row.name}" still holds ${row.productCount} product${
            row.productCount === 1 ? "" : "s"
          }. Move them to another category first.`
        : `Delete "${row.name}"? This cannot be undone.`;

    if (row.productCount > 0) {
      toast.error(warning);
      return;
    }
    if (!window.confirm(warning)) return;

    setBusy(true);
    const res = await fetch(`/api/admin/categories/${row.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      toast.error(data.error ?? "Could not delete that category.");
      return;
    }
    setRows((prev) => prev.filter((c) => c.id !== row.id));
    toast.success(`"${row.name}" deleted`);
    router.refresh();
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;

    setBusy(true);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      toast.error(data.error ?? "Could not save.");
      return;
    }

    setName("");
    toast.success("Category added");
    router.refresh();
  };

  return (
    <section className="border border-line bg-paper-raised p-6 lg:p-7">
      <h2 className="label-lg">Categories</h2>
      <p className="mt-2 max-w-2xl text-xs leading-relaxed text-ink-muted">
        The departments products are filed under. Rename one with the pencil beside its name.
        A category holding products cannot be deleted &mdash; move them to another department
        first, with the arrows on the right, and the delete becomes available.
        GST is charged per department — 18% on sunglasses, 5% on optical frames. Every price
        you enter already includes it, so this rate is for the invoice and the tax breakdown,
        not something added at checkout. Leave it blank to show no rate.
      </p>
      <hr className="rule-deco mt-4 mb-6" />

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">None yet.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
            >
              <div className="min-w-0 flex-1">
                {renaming?.id === row.id ? (
                  /* Renaming in place rather than in a dialog: the shop can
                     see the other departments while choosing a name that has
                     to sit alongside them. Enter saves, Escape abandons. */
                  <div className="flex items-center gap-1.5">
                    <input
                      autoFocus
                      value={renaming.value}
                      onChange={(e) => setRenaming({ id: row.id, value: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void rename();
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      className="field-box !py-1.5 font-display !text-base"
                    />
                    <button
                      type="button"
                      onClick={() => void rename()}
                      title="Save the name"
                      className="p-1.5 text-ink-muted transition-colors hover:text-brass"
                    >
                      <Check className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenaming(null)}
                      title="Leave the name as it was"
                      className="p-1.5 text-ink-muted transition-colors hover:text-ink"
                    >
                      <X className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 truncate font-display text-base">
                    {row.name}
                    {!row.isActive && <span className="label text-brass">Hidden</span>}
                    <button
                      type="button"
                      onClick={() => setRenaming({ id: row.id, value: row.name })}
                      title={`Rename "${row.name}"`}
                      className="shrink-0 p-1 text-ink-muted transition-colors hover:text-brass"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </p>
                )}

                {/* Moving the products out. Shown only while the shop is doing
                    it, because it is a rare thing to want and a row of
                    permanent controls for it would crowd the switches that
                    are used every week. */}
                {moving?.id === row.id && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 border border-dashed border-brass/50 bg-paper p-2.5">
                    <span className="text-xs text-ink-muted">
                      Move {row.productCount} product{row.productCount === 1 ? "" : "s"} to
                    </span>
                    <select
                      value={moving.toId}
                      onChange={(e) => setMoving({ id: row.id, toId: e.target.value })}
                      className="field-box !w-auto !py-1.5 !text-xs"
                    >
                      <option value="">Choose a category…</option>
                      {rows
                        .filter((c) => c.id !== row.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy || !moving.toId}
                      onClick={() => void move()}
                      className="label border border-ink bg-ink px-3 py-1.5 text-[0.6rem] text-paper disabled:opacity-40"
                    >
                      Move
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoving(null)}
                      className="label px-2 py-1.5 text-[0.6rem] text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <p className="mt-0.5 truncate text-xs text-ink-muted">
                  {row.slug} · {row.productCount} product{row.productCount === 1 ? "" : "s"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:shrink-0">
                <label className="label flex items-center gap-2 text-ink-muted">
                  <span>GST</span>
                  <NumberField
                    value={row.gstPercent ?? ""}
                    onCommit={(value) =>
                      void patch(row.id, {
                        gstPercent: value === "" ? null : Number(value),
                      })
                    }
                    min={0}
                    max={50}
                    placeholder="—"
                    className="field-box w-20 !text-xs"
                    aria-label={`GST percentage for ${row.name}`}
                  />
                  <span>%</span>
                </label>

                <label className="label flex cursor-pointer items-center gap-2 text-ink-muted">
                  <input
                    type="checkbox"
                    checked={row.showInMenu}
                    onChange={(e) => void patch(row.id, { showInMenu: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#B08D4F]"
                  />
                  Menu dropdown
                </label>

                <label className="label flex cursor-pointer items-center gap-2 text-ink-muted">
                  <input
                    type="checkbox"
                    checked={row.showOnHome}
                    onChange={(e) => void patch(row.id, { showOnHome: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#B08D4F]"
                  />
                  Homepage box
                </label>

                <label className="label flex cursor-pointer items-center gap-2 text-ink-muted">
                  <input
                    type="checkbox"
                    checked={row.isBoExclusive}
                    onChange={(e) => void patch(row.id, { isBoExclusive: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#B08D4F]"
                  />
                  BO Exclusive
                </label>

                {/* Moving and deleting, apart from the switches by a rule:
                    the switches are reversible with a second click and these
                    two are not. */}
                <span className="flex items-center gap-0.5 border-l border-line pl-3">
                  {row.productCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setMoving(moving?.id === row.id ? null : { id: row.id, toId: "" })
                      }
                      title={`Move the products out of "${row.name}"`}
                      className="p-2 text-ink-muted transition-colors hover:text-brass"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void remove(row)}
                    title={
                      row.productCount > 0
                        ? `"${row.name}" still holds products — move them first`
                        : `Delete "${row.name}"`
                    }
                    className={`p-2 transition-colors disabled:opacity-40 ${
                      row.productCount > 0
                        ? "text-line hover:text-ink-muted"
                        : "text-ink-muted hover:text-[#a8202e]"
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="mt-6 flex flex-wrap items-end gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Sunglasses"
          className="field-box w-56"
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="btn-ink label flex items-center gap-2 px-7 py-3.5"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          {busy ? "Adding…" : "Add Category"}
        </button>
      </form>
    </section>
  );
}
