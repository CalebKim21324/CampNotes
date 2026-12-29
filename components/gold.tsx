import css from "@/components/gold.module.css"
import { cn } from "@/lib/utils"

/** What a heading is about: in gold, with a stroke of the same gold drawn under it. */
export default function Gold({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" className={cn(css.stroke, "absolute -left-[2%] top-[90%] h-[0.3em] w-[104%]")}>
        <path d="M0 7 C24 2.6 62 .8 100 2.6 C72 3.6 36 5.4 13 9 C8 9.8 1 9.2 0 7Z" />
      </svg>
      <span className={cn(css.gold, "relative")}>{children}</span>
    </span>
  )
}
