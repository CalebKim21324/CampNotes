import Image from "next/image"

import Portrait from "@/components/portrait"

/** A question to start from, with the champion it's about or a piece of the map's art. */
export interface Suggestion {
  question: string
  champion?: string
  art?: { src: string; position: string }
}

const SIZE = 36

export default function Suggestions({
  suggestions,
  onAsk,
  busy,
}: {
  suggestions: Suggestion[]
  onAsk: (question: string) => void
  busy: boolean
}) {
  return (
    <ul
      aria-label="Example questions"
      // The pictures line up with the page, and what lights up around them hangs over its edge.
      className="-mx-2 grid gap-1 sm:grid-cols-2">
      {suggestions.map(({ question, champion, art }) => (
        <li key={question}>
          <button
            type="button"
            aria-disabled={busy}
            // A double click would ask it twice.
            onClick={(e) => !busy && e.detail < 2 && onAsk(question)}
            className="press group flex w-full items-center gap-3 rounded-xl p-2 text-left text-[15px] leading-snug text-gray-600 hover:bg-gray-100 hover:text-gray-900 aria-disabled:cursor-default aria-disabled:text-gray-400 aria-disabled:hover:bg-transparent"
          >
            {champion && <Portrait id={champion} size={SIZE} />}
            {art && (
              <span className="relative shrink-0 overflow-hidden rounded bg-gray-100" style={{ width: SIZE, height: SIZE }}>
                <Image src={art.src} alt="" fill sizes="96px" className="scale-[1.6] object-cover" style={{ objectPosition: art.position }} />
              </span>
            )}
            {question}
          </button>
        </li>
      ))}
    </ul>
  )
}
