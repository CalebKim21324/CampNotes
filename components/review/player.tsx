"use client"

import { createContext, use, useRef } from "react"

import type { Fight } from "@/components/review/types"

/** What the recording at the top of the page can do for the rest of it. */
export interface Player {
  /** Brings the recording into view and plays a fight from one of its steps. `from` is the button to come back to. */
  replay: (fight: Fight, step: number, rate: number, from: HTMLElement) => void
}

const PlayerContext = createContext<React.RefObject<Player | null> | null>(null)

/** Around everything that shares one recording: `Watch` holds it, the fights further down play it. */
export function SharedPlayer({ children }: { children: React.ReactNode }) {
  const player = useRef<Player>(null)
  return <PlayerContext value={player}>{children}</PlayerContext>
}

export const usePlayer = () => use(PlayerContext)
