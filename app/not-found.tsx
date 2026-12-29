import Link from "next/link"

import { PageTransition } from "@/components/motion"

export default function NotFound() {
  return (
    <PageTransition>
      <div className="max-w-md pt-10">
        <h1 className="text-[1.625rem] sm:text-[2rem]">Nothing at this address</h1>
        <p className="mt-4 text-gray-600">
          If you were looking for a champion, it may not be played in the jungle often enough to rank. The tier list shows every one that is.
        </p>
        <Link
          href="/tierlist"
          className="press mt-6 inline-flex h-12 items-center rounded-lg border px-7 text-sm font-medium text-gray-900 hover:bg-gray-100"
        >
          See the tier list
        </Link>
      </div>
    </PageTransition>
  )
}
