import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

export const bannerSchema = z.object({
  mediaUrl: z.string().trim().min(1, "Upload an image or video"),
  // The same picture cropped tall, for phones. Art direction rather than
  // resizing: a 16:9 banner cropped to a phone's shape loses whichever edge
  // the designer put the type on, so the tall crop is a separate file.
  // Absent means "use mediaUrl at every width".
  mediaUrlMobile: z.string().trim().max(500).nullable().optional(),
  mediaType: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
  posterUrl: z.string().trim().max(500).nullable().optional(),

  eyebrow: z.string().trim().max(80).nullable().optional(),
  kicker: z.string().trim().max(60).nullable().optional(),
  indexLabel: z.string().trim().max(60).nullable().optional(),
  heading: z.string().trim().max(160).nullable().optional(),
  subheading: z.string().trim().max(400).nullable().optional(),
  ctaLabel: z.string().trim().max(40).nullable().optional(),
  ctaHref: z.string().trim().max(300).nullable().optional(),
  // Where the banner itself leads. Separate from ctaHref: an artwork slide
  // has no button, and this is the only link it can carry.
  href: z.string().trim().max(300).nullable().optional(),
  align: z.enum(["LEFT", "CENTRE", "RIGHT"]).default("LEFT"),

  overlay: z.number().int().min(0).max(80).default(35),
  // One second is below the point where a slide can be read at all; ten is
  // long enough that most visitors will have scrolled past regardless.
  durationMs: z.number().int().min(1000).max(30000).default(5000),

  // Which band of the picture survives when the hero crops it to the screen:
  // 0 holds the top edge, 100 the bottom.
  focusY: z.number().int().min(0).max(100).default(40),

  // Finished artwork carries its own headline and wordmark. When this is set
  // the storefront adds none of its own: no caption, no ink veil, no corner
  // initial, and the picture is shown whole rather than cropped to fill.
  artworkOnly: z.boolean().default(false),

  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const banners = await db.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ banners });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = bannerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  // A new slide goes to the end of the running order unless placed explicitly.
  const data = { ...parsed.data };
  if (!data.sortOrder) {
    const last = await db.banner.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    data.sortOrder = (last?.sortOrder ?? 0) + 1;
  }

  const banner = await db.banner.create({ data });
  return NextResponse.json({ banner }, { status: 201 });
}
