/**
 * App logo: a 4-node graph split into two sides (blue / green) with every orange edge cut, i.e. a max cut.
 * Same drawing as app/icon.svg (the browser tab icon); keep the two in step.
 */
export default function Logo({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      <rect width="64" height="64" rx="14" fill="#0f172a" />
      <line x1="17" y1="17" x2="47" y2="47" stroke="#93c5fd" strokeWidth="3" strokeDasharray="4 4" />
      <g stroke="#f47230" strokeWidth="5" strokeLinecap="round">
        <line x1="17" y1="17" x2="47" y2="17" />
        <line x1="47" y1="17" x2="47" y2="47" />
        <line x1="47" y1="47" x2="17" y2="47" />
        <line x1="17" y1="47" x2="17" y2="17" />
      </g>
      <circle cx="17" cy="17" r="8" fill="#257de0" />
      <circle cx="47" cy="47" r="8" fill="#257de0" />
      <circle cx="47" cy="17" r="8" fill="#00b894" />
      <circle cx="17" cy="47" r="8" fill="#00b894" />
    </svg>
  );
}
