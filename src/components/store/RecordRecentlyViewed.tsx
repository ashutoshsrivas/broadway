"use client";

import { useEffect } from "react";
import {
  RECENTLY_VIEWED_COOKIE,
  RECENTLY_VIEWED_DAYS,
  RECENTLY_VIEWED_MAX,
} from "@/lib/recently-viewed";

/**
 * Writes this frame to the recently-viewed cookie.
 *
 * Renders nothing. It runs after paint, which is the right order: the strip
 * on *this* page was rendered from the cookie as it stood before the visit,
 * so it shows where the shopper has just been rather than where they are.
 *
 * The write happens in the browser rather than through a route handler
 * because a cookie cannot be set while a server component renders, and an
 * extra request per product view to set one is a poor trade for something
 * this small. Nothing on the server trusts the value — it is re-validated on
 * the way back in.
 */
export function RecordRecentlyViewed({ productId }: { productId: string }) {
  useEffect(() => {
    if (!productId) return;

    try {
      const current =
        document.cookie
          .split("; ")
          .find((row) => row.startsWith(`${RECENTLY_VIEWED_COOKIE}=`))
          ?.split("=")[1] ?? "";

      // This frame goes to the front, and any earlier sighting of it is
      // dropped, so looking at something twice moves it rather than
      // duplicating it.
      const ids = [
        productId,
        ...decodeURIComponent(current)
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id && id !== productId),
      ].slice(0, RECENTLY_VIEWED_MAX);

      const maxAge = RECENTLY_VIEWED_DAYS * 24 * 60 * 60;
      document.cookie =
        `${RECENTLY_VIEWED_COOKIE}=${encodeURIComponent(ids.join(","))}` +
        `; path=/; max-age=${maxAge}; SameSite=Lax`;
    } catch {
      // Cookies can be refused outright. The strip simply stays empty, which
      // is a fine outcome for a convenience.
    }
  }, [productId]);

  return null;
}
