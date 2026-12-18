import type { Metadata } from "next"
import { Barlow_Condensed, Hanken_Grotesk, Platypi } from "next/font/google"
import Link from "next/link"
import { ThemeProvider } from "next-themes"

import "./globals.css"
import Canopy from "@/components/canopy"
import Navbar from "@/components/navbar"
import Search, { type SearchEntry } from "@/components/search"
import { archetypeOf } from "@/lib/archetypes"
import { portraitUrl } from "@/lib/champions"
import { getGuide } from "@/lib/guides"
import { roster } from "@/lib/roster"
import { soloq } from "@/lib/soloq"

const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" })
const display = Platypi({ subsets: ["latin"], weight: ["700"], variable: "--font-display" })
// Only the class badges use it.
const tough = Barlow_Condensed({ subsets: ["latin"], weight: ["700"], variable: "--font-tough" })

const description = "Jungle tier lists built on real games, and champion guides by a Master jungler."

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need absolute URLs.
  metadataBase: new URL("https://campnotes.vercel.app"),
  title: { default: "Camp Notes", template: "%s | Camp Notes" },
  description,
  // No title or description here: link previews then use each page's own, not "Camp Notes" on every page.
  openGraph: { siteName: "Camp Notes", type: "website" },
}

const footerLink = "underline underline-offset-2 hover:text-gray-900"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const entries: SearchEntry[] = roster.map((c) => ({
    name: c.name,
    href: `/champions/${c.slug}`,
    portrait: portraitUrl(c.id),
    archetype: archetypeOf(c.id),
    hint: getGuide(c.id) ? "Guide" : undefined,
  }))

  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable} ${tough.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Canopy />
          <Navbar />
          <main className="mx-auto min-h-[80vh] max-w-5xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">{children}</main>
          <footer className="border-t bg-paper/60">
            <div className="mx-auto max-w-5xl space-y-3 px-5 py-10 text-xs leading-relaxed text-gray-500 sm:px-8">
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
                . See the{" "}
                <Link className={footerLink} href="/terms">
                  Terms
                </Link>{" "}
                and{" "}
                <Link className={footerLink} href="/privacy">
                  Privacy Policy
                </Link>
                .
              </p>
              <p className="max-w-3xl">
                Camp Notes isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or
                anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated
                properties are trademarks or registered trademarks of Riot Games, Inc.
              </p>
            </div>
          </footer>
          <Search entries={entries} />
        </ThemeProvider>
      </body>
    </html>
  )
}
