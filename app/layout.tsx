import type { Metadata, Viewport } from "next"
import { Barlow_Condensed, Manrope } from "next/font/google"
import Link from "next/link"
import { ThemeProvider } from "next-themes"

import "./globals.css"
import Logo from "@/components/logo"
import Navbar, { type NavLink } from "@/components/navbar"
import Search, { type SearchGroup } from "@/components/search"
import { archetypeOf } from "@/lib/archetypes"
import { championSlug, getChampion, portraitUrl } from "@/lib/champions"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { contents } from "@/lib/fundamentals"
import { writtenGuides } from "@/lib/guides"
import { SITE } from "@/lib/meta"
import { roster } from "@/lib/roster"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

// One variable font for headings and text.
const body = Manrope({ subsets: ["latin"], variable: "--font-body" })
// Only the class badges use it.
const tough = Barlow_Condensed({ subsets: ["latin"], weight: ["700"], variable: "--font-tough" })

const description = "Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master."

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need absolute URLs.
  metadataBase: new URL(SITE),
  title: { default: "Camp Notes", template: "%s | Camp Notes" },
  description,
  // No title or description here: link previews then use each page's own, not "Camp Notes" on every page.
  openGraph: { siteName: "Camp Notes", type: "website" },
}

// The browser's own bars on phones match the page (the theme follows the system unless the toggle overrides it).
export const viewport: Viewport = {
  themeColor: [
    // Dark first: Discord colors a link preview's edge with a page's first theme color, and its dark theme is the
    // one most people use. Browsers still pick by the media query.
    { media: "(prefers-color-scheme: dark)", color: "#090c0a" },
    { media: "(prefers-color-scheme: light)", color: "#fdfefc" },
  ],
}

/** The top bar, in the order of the homepage. Phones only have room for three of these, and find every page in the menu. */
const nav: NavLink[] = [
  { href: "/tierlist", label: "Tier list", phone: true },
  { href: "/guides", label: "Guides", phone: true },
  { href: "/fundamentals", label: "Fundamentals" },
  { href: "/players", label: "Lookup", phone: "roomy" },
  ...(ON_THIS_COMPUTER ? [{ href: "/ask", label: "Ask" }] : []),
  { href: "/about", label: "About" },
]

const footerLink = "underline underline-offset-2 hover:text-gray-900"

/** Every page in one place. */
const footerNav = [
  {
    title: "Tier lists",
    links: [...(soloq ? [{ href: "/tierlist/soloq", label: "Solo queue" }] : []), { href: "/tierlist/pro", label: "Pro play" }],
  },
  {
    title: "Learn",
    links: [
      { href: "/guides", label: "Champion guides" },
      { href: "/fundamentals", label: "Fundamentals" },
      { href: "/players", label: "Player lookup" },
      ...(ON_THIS_COMPUTER ? [{ href: "/ask", label: "Ask Camp Notes" }] : []),
    ],
  },
  {
    title: "Camp Notes",
    links: [
      { href: "/about", label: "About" },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const search: SearchGroup[] = [
    {
      title: "Champion stats",
      entries: roster.map((c) => ({ name: c.name, href: `/champions/${c.slug}`, portrait: portraitUrl(c.id), archetype: archetypeOf(c.id) })),
    },
    {
      title: "Guides",
      entries: writtenGuides().map((g) => ({
        name: `${getChampion(g.championId).name} guide`,
        href: `/guides/${championSlug(g.championId)}`,
        portrait: portraitUrl(g.championId),
      })),
    },
    { title: "Fundamentals", entries: contents().flatMap((part) => part.entries.map((e) => ({ name: e.title, href: `/fundamentals#${e.id}` }))) },
  ]

  return (
    <html
      lang="en"
      className={`${body.variable} ${tough.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Navbar links={nav} />
          <main className="mx-auto min-h-[80vh] max-w-5xl px-5 pb-16 pt-24 sm:px-8 sm:pb-24 sm:pt-32">{children}</main>
          <footer className="border-t bg-paper/60">
            <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
              <div className="flex flex-col gap-8 md:flex-row md:justify-between">
                <div className="max-w-xs">
                  <Link href="/" className="inline-flex items-center gap-2 text-gray-900">
                    <Logo className="h-5 w-5" />
                    <span className="font-display text-base font-semibold tracking-tight">Camp Notes</span>
                  </Link>
                  <p className="mt-3 text-sm leading-relaxed text-gray-500">{description}</p>
                </div>
                {/* On phones the longest group stands beside the two others. */}
                <nav aria-label="Footer" className="grid shrink-0 grid-cols-2 gap-x-10 gap-y-6 text-sm sm:grid-cols-3 sm:gap-x-12">
                  {footerNav.map((group) => (
                    <div key={group.title} className={cn(group.title === "Learn" && "max-sm:row-span-2")}>
                      <p className="font-medium text-gray-900">{group.title}</p>
                      <ul className="mt-1.5">
                        {group.links.map((l) => (
                          <li key={l.href}>
                            <Link href={l.href} className="block py-2 text-gray-500 transition-colors hover:text-gray-900 sm:py-1.5">
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>
              </div>
              <div className="mt-8 space-y-3 border-t pt-7 text-xs leading-relaxed text-gray-500">
                <p>
                  Pro match data from{" "}
                  <a className={footerLink} href="https://lol.fandom.com">
                    Leaguepedia
                  </a>
                  , licensed{" "}
                  <a className={footerLink} href="https://creativecommons.org/licenses/by-sa/3.0/">
                    CC BY-SA 3.0
                  </a>
                  .{" "}
                  {soloq && (
                    <>
                      Solo queue stats from the{" "}
                      <a className={footerLink} href={soloq.source}>
                        Riot API
                      </a>
                      .{" "}
                    </>
                  )}
                  Built by{" "}
                  <Link className={footerLink} href="/about">
                    Caleb Kim
                  </Link>
                  .
                </p>
                <p className="max-w-3xl">
                  Camp Notes isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or
                  anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated
                  properties are trademarks or registered trademarks of Riot Games, Inc.
                </p>
              </div>
            </div>
          </footer>
          <Search groups={search} />
        </ThemeProvider>
      </body>
    </html>
  )
}
