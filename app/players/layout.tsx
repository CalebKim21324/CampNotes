import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { SHOW_UNRELEASED } from "@/lib/drafts"

/** Not public yet (see SHOW_UNRELEASED), so search engines are asked to leave these pages out too. */
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function PlayersLayout({ children }: { children: React.ReactNode }) {
  if (!SHOW_UNRELEASED) notFound()
  return children
}
