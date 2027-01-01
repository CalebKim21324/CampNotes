/*
 * The pictures for the ways into the site, under the homepage's hero. One set, all made the same way: a plain outlined shape behind,
 * and one solid gold shape in front that says what the page is for. They're for wide screens; the menu has its own simpler icons.
 */

const GOLD = "#E9B02C"
const DARK = "#0b100d"
const back = { fill: "currentColor", fillOpacity: 0.12, stroke: "currentColor", strokeOpacity: 0.55, strokeWidth: 1.5 }

function Tile({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 56 56"
      aria-hidden
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-14 w-14 shrink-0 rounded-xl border bg-paper text-gray-900 transition-colors group-hover:border-gray-300"
    >
      {children}
    </svg>
  )
}

/** The tiers on a podium, S in gold above the rest. */
export const TierIcon = () => (
  <Tile>
    <path d="M20 26h-9a3 3 0 0 0-3 3v15a3 3 0 0 0 3 3h9ZM36 31h9a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-9Z" {...back} />
    <path d="M20 12a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v35H20Z" fill={GOLD} />
    <g className="font-display" fontWeight="700" textAnchor="middle">
      <text x="28" y="25" fontSize="14" fill={DARK}>
        S
      </text>
      <g fill="currentColor" fontSize="10">
        <text x="14" y="40">
          A
        </text>
        <text x="42" y="43">
          B
        </text>
      </g>
    </g>
  </Tile>
)

/** A guide's page, and the champion it's about. */
export const GuideIcon = () => (
  <Tile>
    <rect x="9" y="8" width="26" height="36" rx="4" {...back} />
    <path d="M15 15h8M15 20.5h4" stroke="currentColor" strokeWidth="1.9" />
    <path d="M35 15c-6.5 0-11.5 3.5-12.5 10l3.5 1c1-4 4.5-6.5 9-6.5s8 2.5 9 6.5l3.5-1C46.5 18.5 41.5 15 35 15Z" fill={GOLD} />
    <path d="M25 32.5c0-6.5 4-10 10-10s10 3.5 10 10V42l-5.5 6h-9L25 42Z" fill={GOLD} />
    <path d="M27.5 32.5l6 1.5v2.5h-5ZM42.5 32.5l-6 1.5v2.5h5ZM33 38.5h4V48h-4Z" fill={DARK} />
  </Tile>
)

/** An open book, and a graduate's cap on its way up. */
export const LearnIcon = () => (
  <Tile>
    <path d="M28 33c-5-3-11-3.5-19-3v15c8-.5 14 0 19 3 5-3 11-3.5 19-3V30c-8-.5-14 0-19 3ZM28 33v15" {...back} />
    <path d="M19.5 19v6.500c2 2.3 5 3.3 8.5 3.300s6.5-1 8.5-3.300V19Z" fill={GOLD} />
    <path d="M28 8 46 15.8 28 23.6 10 15.800Z" fill={GOLD} stroke={DARK} strokeWidth="1.3" />
    <path d="M43.5 17v7" stroke={GOLD} strokeWidth="2" />
  </Tile>
)

/** A game's scores, looked at up close. */
export const LookupIcon = () => (
  <Tile>
    <rect x="9" y="9" width="32" height="32" rx="4" {...back} />
    <path d="M14.8 34v-7M20.5 34V20" stroke="currentColor" strokeWidth="3" />
    <path d="M40 40l6 6" stroke={GOLD} strokeWidth="4.5" />
    <circle cx="33" cy="33" r="10.5" fill={GOLD} />
    <path d="M28.5 33.300l3.2 3.2 5.8-6.3" stroke={DARK} strokeWidth="2.4" />
  </Tile>
)

/** A question, and the answer that comes back. */
export const AskIcon = () => (
  <Tile>
    <path d="M13 9h20a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H19l-6 5v-5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4Z" {...back} />
    <path d="M20.3 14.800c.3-1.3 1.4-2.1 2.8-2.1 1.6 0 2.8 1 2.8 2.4 0 2-2.8 2.1-2.8 4" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="23.1" cy="22.2" r="1.2" fill="currentColor" />
    <path d="M27 30h16a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4v4.500L37.5 44H27a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4Z" fill={GOLD} />
    <path d="M29 35h12M29 39.200h7.5" stroke={DARK} strokeWidth="2" />
  </Tile>
)
