import { useId, useRef } from "react"

import type { Words } from "@/components/voice/status"
import { hasWords } from "@/components/voice/transcript"
import { cn } from "@/lib/utils"

/** One of each kind of question it can answer. */
const EXAMPLES = [
  "Who are the best junglers right now?",
  "Who plays like Xin Zhao but is stronger?",
  "What do I build on Lee Sin?",
  "How do I first clear on Wukong?",
  "When should I invade?",
]

/** The text field, and a few questions to start from. */
export default function Composer({
  value,
  onChange,
  onAsk,
  busy,
  talking,
  examples,
  problem,
}: {
  value: string
  onChange: (value: string) => void
  onAsk: (question: string) => void
  /** Connecting, or waiting for an answer: the field still takes text, but nothing can be sent. */
  busy: boolean
  /** The button that stops it is then the one to see. */
  talking: boolean
  /** Only until there's a conversation, which needs the room. */
  examples: boolean
  /** Why the last question didn't get an answer. */
  problem?: Words
}) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)

  function ask(question: string) {
    if (busy) return
    onAsk(question)
    // On a computer the next question can be typed right away. On a phone the keyboard would cover the answer.
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
    else field.current?.blur()
  }

  return (
    <div className="px-5 py-4 sm:px-8">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (hasWords(value)) ask(value)
          else field.current?.focus()
        }}
      >
        <label htmlFor={id} className="sr-only">
          Your question
        </label>
        <input
          ref={field}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type your question"
          maxLength={300}
          autoComplete="off"
          enterKeyHint="send"
          className="h-12 min-w-0 flex-1 rounded-lg border border-gray-500 bg-paper px-4 text-base text-gray-900 placeholder:text-gray-500"
        />
        {/* aria-disabled and not disabled, which would drop keyboard focus from the button just pressed. */}
        <button
          type="submit"
          aria-disabled={busy}
          className={cn(
            "press h-12 shrink-0 rounded-lg border px-5 text-sm font-medium aria-disabled:cursor-default aria-disabled:opacity-50",
            talking ? "text-gray-900 hover:bg-gray-100" : "border-transparent bg-gray-900 text-paper hover:opacity-85",
          )}
        >
          Send
        </button>
      </form>
      {problem && (
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          <span className="font-medium text-dangerink">{problem[0]}.</span> {problem[1]}
        </p>
      )}
      {examples && (
        <ul aria-label="Example questions" className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((question) => (
            <li key={question}>
              <button
                type="button"
                aria-disabled={busy}
                // A double click would ask it twice.
                onClick={(e) => e.detail < 2 && ask(question)}
                className="press min-h-9 rounded-lg border px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 aria-disabled:cursor-default aria-disabled:text-gray-400 aria-disabled:hover:bg-transparent"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
