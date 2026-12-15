"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";

/**
 * The upload target: still a click, now also a drop.
 *
 * Two screens had the same dashed label, each with its own hidden file input,
 * and neither accepted a dragged file -- which is how everyone who has used a
 * computer in the last twenty years expects to add a photograph. Rather than
 * bolt drag handlers onto both copies, the control is one component now, so
 * the next screen that needs an upload box gets the behaviour for free.
 *
 * `depth` exists because dragging across a child element fires dragleave on
 * the parent. Counting enter and leave instead of toggling a boolean is what
 * stops the highlight flickering as the pointer crosses the icon and label.
 */
/** The image URL inside a cross-window drag, whatever form it arrived in. */
function droppedImageUrl(dt: DataTransfer): string | null {
  const uriList = dt.getData("text/uri-list").trim();
  const first = uriList.split(/\r?\n/).find((l) => l && !l.startsWith("#"));
  if (first && /^https?:\/\//i.test(first)) return first;

  // Some sources give only HTML. The src of the first <img> in it is the
  // picture that was dragged.
  const html = dt.getData("text/html");
  const src = html && html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (src && /^https?:\/\//i.test(src[1])) return src[1];

  const text = dt.getData("text/plain").trim();
  if (/^https?:\/\//i.test(text)) return text;
  return null;
}

export function ImageDrop({
  onFiles,
  onUrl,
  busy,
  label = "Upload Images",
  accept = "image/jpeg,image/png,image/webp,image/avif",
  className = "",
}: {
  onFiles: (files: FileList | null) => void | Promise<void>;
  /** Given an image dragged from another tab, which carries a link, not a file. */
  onUrl?: (url: string) => void | Promise<void>;
  busy?: boolean;
  label?: string;
  accept?: string;
  className?: string;
}) {
  const [over, setOver] = useState(false);
  const [armed, setArmed] = useState(false);
  const depth = useRef(0);

  const settle = () => {
    depth.current = 0;
    setOver(false);
  };

  // Two things, both about drops that miss the box.
  //
  // A drop anywhere else on the page is a navigation: the browser leaves for
  // the image and takes every unsaved field on the form with it. That is a
  // far worse outcome than nothing happening, and it is the default, so it
  // has to be cancelled at the window.
  //
  // And while a drag is in progress the box lights up, so there is something
  // to aim at. A dashed rectangle the height of one line, below a grid of
  // photographs, is not an obvious target when you are already holding a file.
  useEffect(() => {
    const carriesFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).some((t) =>
        ["Files", "text/uri-list", "text/html"].includes(t),
      );

    const onWindowOver = (e: DragEvent) => {
      if (!carriesFiles(e)) return;
      e.preventDefault();
      setArmed(true);
    };
    const onWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      setArmed(false);
      settle();
    };
    const onWindowLeave = (e: DragEvent) => {
      if (e.relatedTarget === null) setArmed(false);
    };

    window.addEventListener("dragover", onWindowOver);
    window.addEventListener("drop", onWindowDrop);
    window.addEventListener("dragleave", onWindowLeave);
    return () => {
      window.removeEventListener("dragover", onWindowOver);
      window.removeEventListener("drop", onWindowDrop);
      window.removeEventListener("dragleave", onWindowLeave);
    };
  }, []);

  return (
    <label
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current += 1;
        setOver(true);
      }}
      onDragOver={(e) => {
        // Without this the browser takes the drop itself and navigates away
        // to the image, losing whatever is half-filled in on the form.
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        depth.current -= 1;
        if (depth.current <= 0) settle();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        settle();
        setArmed(false);
        if (e.dataTransfer.files?.length) {
          void onFiles(e.dataTransfer.files);
          return;
        }
        // Dragged from another tab rather than from a folder: no file, a link.
        const url = droppedImageUrl(e.dataTransfer);
        if (url && onUrl) void onUrl(url);
      }}
      className={`label flex cursor-pointer items-center justify-center gap-2.5 border border-dashed transition-all ${
        over
          ? "border-brass bg-brass/15 py-10 text-brass"
          : armed
            ? "border-brass bg-brass/5 py-10 text-brass"
            : "border-line py-7 text-ink-muted hover:border-brass hover:text-brass"
      } ${className}`}
    >
      <Upload className="h-4 w-4" strokeWidth={1.5} />
      {busy ? "Uploading…" : over ? "Drop to upload" : armed ? "Drop it here" : label}
      <input
        type="file"
        accept={accept}
        multiple
        onChange={(e) => {
          void onFiles(e.target.files);
          // Cleared so choosing the same file twice in a row still fires a
          // change event -- otherwise a re-upload after a delete does nothing.
          e.target.value = "";
        }}
        className="sr-only"
      />
    </label>
  );
}
