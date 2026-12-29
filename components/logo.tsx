/**
 * The Camp Notes mark: a ward standing in the brush. The brush and the post take the text color, and the gem is always green,
 * with a lighter half like the cut gem of the homepage's ward. Repeated in app/icon.svg and lib/og.tsx.
 */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M44.5 53h11c0 16-2 30-5.5 44-3.5-14-5.5-28-5.5-44ZM41 94C39 68 29 47 5 35c4 26 13 46 36 59ZM59 94c2-26 12-47 36-59-4 26-13 46-36 59Z" fill="currentColor" />
      <path d="M50 2 67 24 50 46 33 24Z" className="fill-[#35843a] dark:fill-[#4fb34c]" />
      <path d="M50 2v44L33 24Z" className="fill-[#5cb556] dark:fill-[#8be886]" />
    </svg>
  )
}
