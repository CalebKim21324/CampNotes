import type { Metadata, Viewport } from "next"
import { Barlow_Condensed, Manrope } from "next/font/google"
import Link from "next/link"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "next-themes"

import "./globals.css"
import Logo from "@/components/logo"
import Navbar from "@/components/navbar"
import PhoneTabs from "@/components/phone-tabs"
import Search, { type SearchGroup } from "@/components/search"
import { archetypeOf } from "@/lib/archetypes"
import { championSlug, getChampion, portraitUrl } from "@/lib/champions"
import { ASK_IS_OPEN } from "@/lib/drafts"
import { contents } from "@/lib/fundamentals"
import { writtenGuides } from "@/lib/guides"
import { SITE, TAGLINE } from "@/lib/meta"
import { roster } from "@/lib/roster"
import { soloq } from "@/lib/soloq"

// One variable font for headings and text.
const body = Manrope({ subsets: ["latin"], variable: "--font-body" })
// Only the class badges use it.
const tough = Barlow_Condensed({ subsets: ["latin"], weight: ["700"], variable: "--font-tough" })

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need absolute URLs.
  metadataBase: new URL(SITE),
  title: { default: "Camp Notes", template: "%s | Camp Notes" },
  description: TAGLINE,
  // Every page names its own address as the one to list, so copies with extra parameters don't compete with it.
  alternates: { canonical: "./" },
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

/** What the menu doesn't have: all the footer needs on phones, where the tabs are always there. */
const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/terms", label: "Terms and credits" },
  { href: "/privacy", label: "Privacy" },
]

const footerLink = "underline underline-offset-2 hover:text-gray-900"

/** Every page in one place, on wider screens. */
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
      ...(ASK_IS_OPEN ? [{ href: "/ask", label: "Ask Camp Notes" }] : []),
    ],
  },
  {
    title: "Camp Notes",
    links: [
      { href: "/about", label: "About" },
      { href: "/terms", label: "Terms and credits" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
]

/** Riot asks for this where players can see it. */
const notice =
  "Camp Notes isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc."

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
          <Navbar ask={ASK_IS_OPEN} />
          <PhoneTabs />
          <main className="mx-auto min-h-[80vh] max-w-5xl px-[var(--side)] pb-12 pt-20 sm:pb-24 sm:pt-32">{children}</main>
          <footer className="border-t bg-paper max-md:pb-[calc(var(--tabs)+env(safe-area-inset-bottom))]">
            <div className="wide py-10 max-md:hidden">
              <div className="flex justify-between gap-8">
                <div className="max-w-xs">
                  <Link href="/" className="inline-flex items-center gap-2 text-gray-900">
                    <Logo className="h-7 w-7" />
                    <span className="font-display text-xl font-semibold tracking-tight">Camp Notes</span>
                  </Link>
                  <p className="mt-3 text-sm leading-relaxed text-gray-500">{TAGLINE}</p>
                </div>
                <nav aria-label="Footer" className="grid shrink-0 grid-cols-3 gap-x-12 text-sm">
                  {footerNav.map((group) => (
                    <div key={group.title}>
                      <p className="font-medium text-gray-900">{group.title}</p>
                      <ul className="mt-1.5">
                        {group.links.map((l) => (
                          <li key={l.href}>
                            <Link href={l.href} className="block py-1.5 text-gray-500 transition-colors hover:text-gray-900">
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>
              </div>
              <div className="mt-8 grid gap-x-16 gap-y-3 border-t pt-5 text-xs leading-relaxed text-gray-500 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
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
                <p>{notice}</p>
              </div>
            </div>
            <div className="wide pb-2.5 pt-1.5 md:hidden">
              <nav aria-label="Footer" className="flex gap-5 text-xs text-gray-600">
                {footerLinks.map((l) => (
                  <Link key={l.href} href={l.href} className="whitespace-nowrap py-2 transition-colors hover:text-gray-900">
                    {l.label}
                  </Link>
                ))}
              </nav>
              <p className="text-[10px] leading-snug text-gray-500">{notice}</p>
            </div>
          </footer>
          <Search groups={search} />
        </ThemeProvider>
        {/* Counts page views without cookies, on the live site only. The privacy page says what it records. */}
        {process.env.VERCEL_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
