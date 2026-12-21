/**
 * A demo or playground preview in its own frame (`/preview/<name>`), so no CSS of the docs
 * site reaches it. The page inside sets the frame's height (preview-runtime.tsx); `minHeight`
 * is what it has until then, and without JavaScript.
 */
export function PreviewIframe({
  name,
  title,
  minHeight = 112,
}: {
  name: string;
  title: string;
  minHeight?: number;
}) {
  return (
    <iframe
      src={`/preview/${name}`}
      title={title}
      loading="lazy"
      className="block min-h-full w-full border-0"
      style={{ blockSize: minHeight }}
      // The page inside may have set its height before this page hydrates.
      suppressHydrationWarning
    />
  );
}
