// Aviut brand logo (images made from the official logo, see public/brand/).
// The full logo includes the "AVIUT" wordmark; LogoMark is the cross-and-check icon only.

const FULL_RATIO = 366 / 160; // width / height of public/brand/aviut-logo*.png
const MARK_RATIO = 336 / 256; // width / height of public/brand/aviut-mark.png

/** Icon only: the cross with the check mark. `size` is the height in px. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/aviut-mark.png"
      alt=""
      aria-hidden="true"
      width={Math.round(size * MARK_RATIO)}
      height={size}
      className="shrink-0 select-none"
      draggable={false}
    />
  );
}

/**
 * Full logo with the AVIUT wordmark. `size` is the old icon size: the logo is drawn about
 * 1.3x that tall so it reads at the same weight as before.
 */
export function Logo({
  size = 36,
  onDark = false,
}: {
  size?: number;
  /** Kept for older call sites; the new logo has no tagline */
  withTagline?: boolean;
  /** White lettering for navy backgrounds */
  onDark?: boolean;
}) {
  const height = Math.round(size * 1.3);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={onDark ? "/brand/aviut-logo-light.png" : "/brand/aviut-logo.png"}
      alt="Aviut"
      width={Math.round(height * FULL_RATIO)}
      height={height}
      className="shrink-0 select-none"
      draggable={false}
    />
  );
}
