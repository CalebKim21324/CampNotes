const block = "rounded-lg bg-gray-100 motion-safe:animate-pulse"

/** The shape of a player's page while Riot answers. */
export default function LoadingPlayer() {
  return (
    <div role="status">
      <span className="sr-only">Looking up the player</span>
      <div aria-hidden className="pt-24 sm:pt-32">
        <div className={`${block} h-12 w-72 max-w-full`} />
        <div className="mt-6 flex items-center gap-4">
          <div className={`${block} h-14 w-14`} />
          <div className="space-y-2.5">
            <div className={`${block} h-4 w-36`} />
            <div className={`${block} h-3.5 w-56`} />
          </div>
        </div>
        <div className="mt-24 grid gap-x-14 gap-y-10 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {[3, 2].map((rows) => (
            <div key={rows} className="space-y-4">
              {Array.from({ length: rows }, (_, i) => (
                <div key={i} className={`${block} h-24`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
