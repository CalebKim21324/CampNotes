import { Fragment } from "react"
import Link from "next/link"

/**
 * Text with **key terms** shown highlighted, so a reader skimming the page still gets the point, and
 * [links](/fundamentals#first-camp) to other pages of the site.
 */
export function Rich({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g).map((piece, i) => {
    if (piece.startsWith("**")) {
      return (
        <mark key={i} className="hl">
          {piece.slice(2, -2)}
        </mark>
      )
    }
    const link = piece.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) {
      return (
        <Link
          key={i}
          href={link[2]}
          className="font-medium text-gray-900 underline decoration-brush decoration-2 underline-offset-4 transition-colors hover:text-brushink"
        >
          {link[1]}
        </Link>
      )
    }
    return <Fragment key={i}>{piece}</Fragment>
  })
}
