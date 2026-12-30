import Link from "next/link"

import { PageTransition } from "@/components/motion"
import { secondary } from "@/lib/button"
import { cn } from "@/lib/utils"

export default function NotFound() {
  return (
    <PageTransition>
      <div className="max-w-md pt-10">
        <h1 className="text-[1.625rem] sm:text-[2rem]">Nothing at this address</h1>
        <p className="mt-4 text-gray-600">
          If you were looking for a champion, it may not be played in the jungle often enough to rank. The tier list shows every one that is.
        </p>
        <Link href="/tierlist" className={cn(secondary, "mt-6")}>
          See the tier list
        </Link>
      </div>
    </PageTransition>
  )
}
