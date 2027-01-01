import { BookOpen, House, Lightbulb, MessageCircle, Target, Trophy, type LucideIcon } from "lucide-react"

export interface Page {
  href: string
  label: string
  Icon: LucideIcon
}

/** The site's main pages. The menu bar and the tabs on phones both use this list, so the names, icons and order always match. About is in the
 * footer on both: the menu is for what people come to use. */
export const PAGES: Page[] = [
  { href: "/tierlist", label: "Tier list", Icon: Trophy },
  { href: "/guides", label: "Guides", Icon: BookOpen },
  { href: "/fundamentals", label: "Learn", Icon: Lightbulb },
  { href: "/players", label: "Lookup", Icon: Target },
]
/** Phones only: wider screens go home by the site's name. */
export const HOME: Page = { href: "/", label: "Home", Icon: House }
/** A button in the menu bar on every screen. */
export const ASK: Page = { href: "/ask", label: "Ask a question", Icon: MessageCircle }

/** Whether the page at `pathname` is `href` or belongs to it. */
export function isCurrent(href: string, pathname: string) {
  const under = (h: string) => pathname === h || pathname.startsWith(`${h}/`)
  // Champion pages belong to the tier list, which is how you get to them.
  return under(href) || (href === "/tierlist" && under("/champions"))
}
