/** The jungle role mark, redrawn as clean shapes. Inherits the text color. */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="currentColor">
      <path d="M26 8C44 26 58 50 58 72c0 8-1 14-4 20L26 67c0-16-6-30-17-38 13 3 22 11 29 24 1-16-4-32-12-45Z" />
      <path d="M78 8C70 24 66 34 66 44c0 6-2 11-4 16-2-7-4-12-7-17 6-13 13-25 23-35Z" />
      <path d="M93 32C82 40 78 52 78 67L66 78c0-21 10-38 27-46Z" />
    </svg>
  )
}
