/** The site's buttons are one size everywhere, so two next to each other always match. */
const base = "press inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-5 text-sm font-medium sm:px-6"

/** The one thing to do next. */
export const primary = `${base} cta`
/** Everything else. */
export const secondary = `${base} border border-gray-200 bg-paper/60 text-gray-900 shadow-[0_1px_2px_rgb(0_0_0/0.05)] backdrop-blur transition-colors hover:border-gray-300 hover:bg-gray-100`
/** Around buttons that belong together: they share a phone's width evenly, and take only what they need from there up. */
export const buttons = "flex flex-wrap gap-2 max-sm:[&>*]:flex-1 max-sm:[&>*]:px-2.5 sm:gap-3"
