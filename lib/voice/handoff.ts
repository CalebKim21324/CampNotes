/**
 * A question typed on the homepage, on its way to /ask. It goes through the tab's own storage and not the address, so what
 * someone asks never ends up in a link, and no link can make a visitor ask something.
 */
const KEY = "ask-question"

export function leaveQuestion(question: string) {
  try {
    sessionStorage.setItem(KEY, question)
  } catch {
    // Storage is blocked: /ask opens with an empty field.
  }
}

/** The question left for /ask, once: reloading the page doesn't ask it again. */
export function takeQuestion() {
  try {
    const question = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return question
  } catch {
    return null
  }
}
