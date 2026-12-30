import { useEffect, useId, useRef } from "react"
import { ArrowUp } from "lucide-react"

import type { AskState } from "@/components/voice/session"
import { describe } from "@/components/voice/status"
import { hasWords } from "@/components/voice/transcript"
import { MAX_QUESTION } from "@/lib/voice/types"

/** The text field, with the send button in it. */
export default function Composer({
  state,
  value,
  onChange,
  onAsk,
}: {
  state: AskState
  value: string
  onChange: (value: string) => void
  onAsk: (question: string) => void
}) {
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  /** Waiting for an answer: the field still takes text, but nothing can be sent. */
  const busy = state.phase === "waiting"
  /** What went wrong. That it's looking something up shows in the conversation. */
  const problem = busy ? undefined : describe(state)
  const empty = !hasWords(value)

  // On a computer the first question can be typed right away. On a phone this would open the keyboard over the page.
  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
  }, [])

  function submit() {
    if (empty) return field.current?.focus()
    if (busy) return
    onAsk(value)
    // The next one, too. On a phone the keyboard would cover the answer.
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
    else field.current?.blur()
  }

  return (
    <>
      {problem && (
        <p className="mb-3 text-sm leading-relaxed text-gray-600">
          <span className="font-medium text-dangerink">{problem[0]}.</span> {problem[1]}
        </p>
      )}
      <div className="rounded-2xl border border-gray-400 bg-paper transition-colors has-[textarea:focus]:border-brush">
        <form
          className="flex items-end gap-1 p-2"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <label htmlFor={id} className="sr-only">
            Your question
          </label>
          <textarea
            ref={field}
            id={id}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              // Shift+Enter starts a new line, and so does Enter while an input method is still picking characters.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return
              e.preventDefault()
              submit()
            }}
            placeholder="Ask a jungle question"
            maxLength={MAX_QUESTION}
            autoComplete="off"
            enterKeyHint="send"
            className="max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-[1rem] leading-6 sm:text-base sm:leading-6 text-gray-900 outline-none [field-sizing:content] [scrollbar-width:thin] placeholder:text-gray-500"
          />
          {/* aria-disabled and not disabled, which would drop keyboard focus from the button just pressed. */}
          <button
            type="submit"
            aria-disabled={busy || empty}
            aria-label="Send"
            className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-paper hover:opacity-85 aria-disabled:cursor-default aria-disabled:bg-gray-100 aria-disabled:text-gray-400 aria-disabled:hover:opacity-100"
          >
            <ArrowUp aria-hidden className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        </form>
      </div>
      {/* The field takes no more than this, and cuts off the rest of anything pasted. */}
      <p role="status" className="mt-2 px-3 text-sm text-gray-600 empty:hidden">
        {value.length >= MAX_QUESTION && `That's the most a question can have: ${MAX_QUESTION} characters.`}
      </p>
    </>
  )
}
