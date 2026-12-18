import { Fragment } from "react"

/** Text with **key terms** shown highlighted, so a reader skimming the page still gets the point. */
export function Rich({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((piece, i) =>
    piece.startsWith("**") ? (
      <mark key={i} className="hl">
        {piece.slice(2, -2)}
      </mark>
    ) : (
      <Fragment key={i}>{piece}</Fragment>
    ),
  )
}
