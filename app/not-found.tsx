import Link from "next/link"

import { PageTransition, SplashArt } from "@/components/motion"
import { secondary } from "@/lib/button"
import { cn } from "@/lib/utils"

export default function NotFound() {
  return (
    <PageTransition>
      <div className="grid items-center gap-8 md:min-h-[60vh] md:grid-cols-2 md:gap-14">
        <span className="relative block h-52 overflow-hidden rounded-2xl bg-[#0b100d] sm:h-72 md:order-last md:h-96">
          <SplashArt src="/monsters/scuttle.webp" position="50% 50%" still eager sizes="(min-width: 768px) 480px, 100vw" />
        </span>
        <div>
          <h1 className="text-[2rem] leading-tight tracking-tighter sm:text-[2.5rem] sm:leading-tight">
            Nothing at this address
          </h1>
          <p className="mt-4 text-gray-600">
            If you were looking for a champion, it may not be played in the jungle often enough to rank. The tier list shows
            every one that is.
          </p>
          <Link href="/tierlist" className={cn(secondary, "mt-6")}>
            See the tier list
          </Link>
        </div>
      </div>
    </PageTransition>
  )
}
