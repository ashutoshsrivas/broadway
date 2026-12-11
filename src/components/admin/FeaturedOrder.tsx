"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ChevronUp, ChevronDown } from "lucide-react";

export type FeaturedRow = {
  id: string;
  name: string;
  brandName: string | null;
  imageUrl: string | null;
};

/**
 * The order featured frames appear in.
 *
 * Moved with buttons rather than by dragging, to match the banners and the
 * navigation and because the shop is run from a phone: dragging a row on a
 * touch screen fights the page's own scrolling, and on a long list it loses
 * every time.
 *
 * The move is shown at once and saved behind it, so the list never sits still
 * waiting for the network on a hill-station connection.
 */
export function FeaturedOrder({ initial }: { initial: FeaturedRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [saving, setSaving] = useState(false);

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;

    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);

    setSaving(true);
    const res = await fetch("/api/admin/products/order", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: next.map((row, i) => ({ id: row.id, sortOrder: i + 1 })),
      }),
    });
    setSaving(false);

    if (!res.ok) {
      setRows(rows); // put it back; the server did not take it
      toast.error("Could not save the order.");
      return;
    }
    router.refresh();
  };

  if (!rows.length) {
    return (
      <p className="border border-dashed border-line px-5 py-6 text-sm text-ink-soft">
        No frames are marked as Featured yet. Tick <strong>Featured</strong> on a product and it
        will appear here, where you can set the order they are shown in.
      </p>
    );
  }

  return (
    <div>
      <ol className="space-y-2">
        {rows.map((row, i) => (
          <li
            key={row.id}
            className="flex items-center gap-3 border border-line bg-paper-raised p-2.5"
          >
            <span className="w-6 shrink-0 text-center text-xs text-ink-muted">{i + 1}</span>

            <div className="h-12 w-12 shrink-0 overflow-hidden border border-line bg-paper-sunk">
              {row.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.imageUrl} alt="" className="h-full w-full object-cover" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              {row.brandName && (
                <p className="truncate text-[0.7rem] uppercase tracking-wide text-ink-muted">
                  {row.brandName}
                </p>
              )}
              <Link
                href={`/admin/products/${row.id}`}
                className="block truncate text-sm hover:text-brass"
              >
                {row.name}
              </Link>
            </div>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0 || saving}
                aria-label={`Move ${row.name} up`}
                className="border border-line p-2 disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === rows.length - 1 || saving}
                aria-label={`Move ${row.name} down`}
                className="-ml-px border border-line p-2 disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-xs leading-relaxed text-ink-soft">
        This is the order used wherever the shop is sorted by <strong>Featured</strong>. The shop
        page itself opens on newest first, so this is what a shopper sees once they choose
        Featured from the sort menu.
      </p>
    </div>
  );
}
