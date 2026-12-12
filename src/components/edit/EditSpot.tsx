"use client";

import { useEditMode } from "@/components/edit/edit-context";

/**
 * Marks a block of the page as editable wording.
 *
 * With edit mode off this renders its children and nothing else — no wrapper
 * element, no attributes, no stray bytes in the page a shopper downloads.
 *
 * With it on, the wrapper is `display: contents`, which means it generates no
 * box of its own: the children go on being laid out by whatever contains
 * them, so a heading inside a flex row is still a flex item and nothing on
 * the page moves by a pixel. The pencil and the dashed outline are drawn by
 * the overlay, in a fixed layer above the page, for the same reason — the one
 * thing an editing mode must never do is change the layout it is there to let
 * you edit.
 */
export function EditSpot({
  keys,
  label,
  children,
}: {
  /** Which copy fields this block is made of, in the order to show them. */
  keys: string[];
  /** What to call it in the panel, e.g. "The opening banner". */
  label?: string;
  children: React.ReactNode;
}) {
  const { editing } = useEditMode();
  if (!editing) return <>{children}</>;

  return (
    <span
      data-edit-spot=""
      data-edit-keys={keys.join(",")}
      data-edit-label={label ?? ""}
      style={{ display: "contents" }}
    >
      {children}
    </span>
  );
}
