import { useId } from "react"

const EXAMPLES = ["Who are the best junglers right now?", "Is Wukong good this patch?", "Compare Viego and Graves", "Who is in S tier?"]

/** Typing as an equal way in: a text field, and a few questions to start from. Neither needs a microphone. */
export default function Composer({
  value,
  onChange,
  onAsk,
  busy,
}: {
  value: string
  onChange: (value: string) => void
  onAsk: (question: string) => void
  /** Connecting: the field still takes text, but nothing can be sent. */
  busy: boolean
}) {
  const id = useId()
  return (
    <div className="border-t px-5 py-6 sm:px-8">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onAsk(value)
        }}
      >
        <label htmlFor={id} className="text-sm font-medium text-gray-900">
          Type a question instead
        </label>
        <div className="mt-2.5 flex gap-2">
          <input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            className="h-11 min-w-0 flex-1 rounded-lg border border-gray-500 bg-paper px-4 text-base text-gray-900"
          />
          {/* aria-disabled and not disabled, which would drop keyboard focus from the button just pressed. */}
          <button
            type="submit"
            aria-disabled={busy || !value.trim()}
            className="press h-11 shrink-0 rounded-lg border px-5 text-sm font-medium text-gray-900 hover:bg-gray-100 aria-disabled:cursor-default aria-disabled:text-gray-400 aria-disabled:hover:bg-transparent"
          >
            Send
          </button>
        </div>
      </form>
      <ul aria-label="Example questions" className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((question) => (
          <li key={question}>
            <button
              type="button"
              aria-disabled={busy}
              // A double click would ask it twice.
              onClick={(e) => e.detail < 2 && onAsk(question)}
              className="press min-h-9 rounded-lg border px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 aria-disabled:cursor-default aria-disabled:text-gray-400 aria-disabled:hover:bg-transparent"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
