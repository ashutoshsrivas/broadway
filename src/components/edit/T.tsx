"use client";

import { useContext } from "react";
import { TextContext, useEditMode } from "@/components/edit/edit-context";

/**
 * A word on the site the shop may rewrite.
 *
 *   <T k="cart.checkout">Proceed to Checkout</T>
 *
 * The wording the site ships with stays where it is, as the children — so
 * reading the component still tells you what the button says, and a key that
 * has never been edited costs a database row of exactly nothing. The shop's
 * version, if there is one, arrives through the provider and is swapped in.
 *
 * It works in a server component and a client one alike, which is why it is
 * an element rather than a hook: half this site's labels live in components
 * that cannot call hooks, and two ways of doing the same thing is how a
 * registry starts drifting from the pages it describes.
 */
export function TextProvider({
  overrides,
  children,
}: {
  overrides: Record<string, string>;
  children: React.ReactNode;
}) {
  return <TextContext.Provider value={overrides}>{children}</TextContext.Provider>;
}

export function T({ k, children }: { k: string; children: string }) {
  const overrides = useContext(TextContext);
  const { editing, open } = useEditMode();
  const written = overrides[`ui.${k}`]?.trim();
  const text = written || children;

  // In edit mode every label becomes its own little target. They are far too
  // small and too numerous for the outline-and-pencil treatment the blocks
  // get, so a label is simply clickable, with a dotted underline to say so.
  if (editing) {
    return (
      <span
        className="ui-text-edit"
        role="button"
        tabIndex={0}
        title={`Edit: "${text}"`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          open([`ui.${k}`], "This label");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open([`ui.${k}`], "This label");
          }
        }}
      >
        {text}
      </span>
    );
  }

  return <>{text}</>;
}
