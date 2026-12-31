import Link from "next/link"

import { SplashArt } from "@/components/motion"
import { buttons, primary, secondary } from "@/lib/button"
import { ASK_IS_OPEN } from "@/lib/drafts"
import { cn } from "@/lib/utils"

/** The end of the homepage: what to do next, over the raptors. Dark in both themes, since the words lie on art. */
export default function Closing() {
  return (
    <section className="dark relative isolate flex min-h-[25rem] items-end overflow-hidden bg-[#120b07] text-ink sm:min-h-[27rem] md:items-center">
      <span aria-hidden className="absolute inset-0 -z-10 max-md:bottom-[34%] md:left-[34%]">
        <SplashArt src="/monsters/raptors.webp" still position="50% 45%" sizes="(min-width: 768px) 1300px, 700px" />
        <span className="absolute inset-0 bg-gradient-to-t from-[#120b07] to-transparent to-50% md:bg-gradient-to-r md:to-45%" />
      </span>
      <div className="wide py-10 md:py-16">
        <h2 className="max-w-md text-3xl leading-[1.12] sm:text-4xl sm:leading-[1.12]">Camps spawn at 0:55. Have a plan by then.</h2>
        <p className="mt-3 max-w-sm text-gray-700">Pick a jungler, learn the clear, and know what comes after it.</p>
        <div className={cn(buttons, "mt-7")}>
          <Link href="/tierlist" className={primary}>
            See the tier list
          </Link>
          <Link href={ASK_IS_OPEN ? "/ask" : "/guides"} className={secondary}>
            {ASK_IS_OPEN ? "Ask a question" : "Browse guides"}
          </Link>
        </div>
      </div>
    </section>
  )
}
