import css from "@/components/gold.module.css"
import Underline from "@/components/underline"
import { cn } from "@/lib/utils"

/** What a heading is about, with a gold line under it. The words stay plain: gold words would read as A tier. */
export default function Gold({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <Underline from="var(--gold)" className={cn(css.stroke, "top-full")} />
      {children}
    </span>
  )
}
