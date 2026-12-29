const block = "rounded-lg bg-gray-100 motion-safe:animate-pulse"

/**
 * The shape of a player's page while Riot answers: the name, the rank and the first games where they'll be. As tall as the
 * screen, so the footer waits below it and isn't pushed down when the page arrives.
 */
export default function LoadingPlayer() {
  return (
    <div role="status" className="min-h-svh">
      <span className="sr-only">Looking up the player</span>
      <div aria-hidden className="pt-16 sm:pt-20">
        {[
          { icon: "h-16 sm:h-20", lines: ["h-10 w-60"] },
          { icon: "h-12 sm:h-14", lines: ["h-4 w-36", "h-3.5 w-56"] },
        ].map(({ icon, lines }) => (
          <div key={icon} className="mb-5 flex items-center gap-4 sm:gap-5">
            <div className={`${block} ${icon} w-16 shrink-0 sm:w-20`} />
            <div className="min-w-0 space-y-2.5">
              {lines.map((line) => (
                <div key={line} className={`${block} ${line} max-w-full`} />
              ))}
            </div>
          </div>
        ))}
        <div className={`${block} mt-32 h-8 w-48`} />
        <div className="mt-8 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${block} h-32`} />
          ))}
        </div>
      </div>
    </div>
  )
}
