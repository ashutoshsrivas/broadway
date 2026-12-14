"use client";

import { useRef, useState } from "react";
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
export function ImageDrop({
  onFiles,
  busy,
  label = "Upload Images",
  accept = "image/jpeg,image/png,image/webp,image/avif",
  className = "",
}: {
  onFiles: (files: FileList | null) => void | Promise<void>;
  busy?: boolean;
  label?: string;
  accept?: string;
  className?: string;
}) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  const settle = () => {
    depth.current = 0;
    setOver(false);
  };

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
        settle();
        if (e.dataTransfer.files?.length) void onFiles(e.dataTransfer.files);
      }}
      className={`label flex cursor-pointer items-center justify-center gap-2.5 border border-dashed py-7 transition-colors ${
        over
          ? "border-brass bg-brass/10 text-brass"
          : "border-line text-ink-muted hover:border-brass hover:text-brass"
      } ${className}`}
    >
      <Upload className="h-4 w-4" strokeWidth={1.5} />
      {busy ? "Uploading…" : over ? "Drop to upload" : label}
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
