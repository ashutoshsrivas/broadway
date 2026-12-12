"use client";

import { createContext, useContext } from "react";

/**
 * The two small contexts the storefront reads, kept apart from the editor
 * that writes them.
 *
 * Every label on the site reads from here. If this file imported the panel,
 * the overlay and the rest of the editing machinery, every shopper would
 * download an editor they can never open -- so the heavy half is loaded only
 * once an admin actually switches edit mode on, and this half stays a few
 * lines of context.
 */
export type EditCtx = {
  editing: boolean;
  open: (keys: string[], label?: string) => void;
};

export const EditContext = createContext<EditCtx>({ editing: false, open: () => {} });
export const TextContext = createContext<Record<string, string>>({});

export function useEditMode() {
  return useContext(EditContext);
}

/** For the few places a label is an attribute rather than something rendered. */
export function useText() {
  const overrides = useContext(TextContext);
  return (key: string, fallback: string) => overrides[`ui.${key}`]?.trim() || fallback;
}
