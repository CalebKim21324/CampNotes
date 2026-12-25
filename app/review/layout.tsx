import type { Metadata } from "next"

// Nothing links here and the live site answers 404, but a private page says so itself too.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return children
}
