import type { Metadata } from "next"

/** Until players can be looked up there's nothing here to search for, so search engines are asked to leave these pages out. */
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function PlayersLayout({ children }: { children: React.ReactNode }) {
  return children
}
