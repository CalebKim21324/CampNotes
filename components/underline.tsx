import css from "@/components/underline.module.css"
import { cn } from "@/lib/utils"

/** The site's underline: a clean line with a small point at each end. It goes inside something `relative`, and takes its size from the text there. */
export default function Underline({ from, to = from, className }: { from: string; to?: string; className?: string }) {
  return <span aria-hidden className={cn(css.line, className)} style={{ "--from": from, "--to": to } as React.CSSProperties} />
}
