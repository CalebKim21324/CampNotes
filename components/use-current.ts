"use client"

import { useEffect, useState } from "react"

/** Which of these sections is being read: the last one whose top has passed the upper third of the screen. */
export function useCurrent(ids: string[]) {
  const [current, setCurrent] = useState(ids[0])
  const key = ids.join()
  useEffect(() => {
    const sections = key.split(",").flatMap((id) => document.getElementById(id) ?? [])
    let frame = 0
    const look = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4
        const passed = sections.filter((s) => s.getBoundingClientRect().top <= innerHeight / 3)
        const now = end ? sections.at(-1) : (passed.at(-1) ?? sections[0])
        if (now) setCurrent(now.id)
      })
    }
    look()
    addEventListener("scroll", look, { passive: true })
    addEventListener("resize", look)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", look)
      removeEventListener("resize", look)
    }
  }, [key])
  return current
}
