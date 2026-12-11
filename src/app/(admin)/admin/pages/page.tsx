import { getSettings } from "@/lib/settings";
import { COPY_GROUPS } from "@/lib/page-copy";
import { PageCopyManager } from "@/components/admin/PageCopyManager";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pages" };

export default async function PagesCopyPage() {
  const settings = (await getSettings()) as Record<string, string | undefined>;

  const values: Record<string, string> = {};
  const defaults: Record<string, string> = {};
  for (const group of COPY_GROUPS) {
    for (const field of group.fields) {
      // Empty means "not written yet", and the placeholder shows the wording
      // the page is actually using. Prefilling every box with the shipped text
      // would make it impossible to tell at a glance what anyone had changed.
      values[field.key] = settings[field.key] ?? "";
      defaults[field.key] = field.default;
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="display text-3xl">Pages</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        The wording on the site, page by page. Leave a box empty and the page keeps
        the words it has now — they are shown greyed out as a reminder of what that
        is. Product descriptions, brands and the footer details are edited on their
        own screens.
      </p>

      <div className="mt-8">
        <PageCopyManager groups={COPY_GROUPS} values={values} defaults={defaults} />
      </div>
    </div>
  );
}
