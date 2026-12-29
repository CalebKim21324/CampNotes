import { notFound, redirect } from "next/navigation"

import { SHOW_UNRELEASED } from "@/lib/drafts"

export default function HeroPreview() {
  if (!SHOW_UNRELEASED) notFound()
  redirect("/hero/baron")
}
