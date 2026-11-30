// Simple line icons (inline SVG, so they look the same on every device; no emoji).
const PATHS = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6L6 18",
  bookmark: "M6.5 4h11a.5.5 0 01.5.5V20l-6-4-6 4V4.5a.5.5 0 01.5-.5z",
  calendar: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone:
    "M6.6 3.8l2.2-.5a1 1 0 011.1.6l1.2 2.9a1 1 0 01-.3 1.2L9.3 9.3a11 11 0 005.4 5.4l1.3-1.5a1 1 0 011.2-.3l2.9 1.2a1 1 0 01.6 1.1l-.5 2.2a1 1 0 01-1 .8A15.5 15.5 0 015.8 4.8a1 1 0 01.8-1z",
};

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  className = "h-4 w-4",
  filled = false,
  strokeWidth = 2,
}: {
  name: IconName;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`inline-block shrink-0 ${className}`}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
