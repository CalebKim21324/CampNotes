import { cn } from "@/lib/utils"

/** On each option of a switch: it can be tapped over the switch's full height and a little around it, about 42px, and not just where it's drawn. */
export const tall = "relative before:absolute before:inset-x-0 before:-inset-y-[7px]"

/** The same for the small switches over the tier list, about 40px. */
export const tallSmall = "relative before:absolute before:inset-x-0 before:-inset-y-[8px]"
/** An option on a small switch, and the frame around them. */
export const smallOption = "h-6 whitespace-nowrap rounded-[5px] px-2.5 text-xs transition-colors"
export const smallFrame = "inline-flex shrink-0 rounded-lg border bg-paper/70 p-0.5 backdrop-blur"

/** Switch between a few options. */
export default function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  small,
  className,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  small?: boolean
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn(small ? smallFrame : "inline-flex shrink-0 rounded-lg border bg-paper/70 p-[3px] backdrop-blur", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            small ? [tallSmall, smallOption] : [tall, "h-7 whitespace-nowrap rounded-[5px] px-3 text-[13px] transition-colors max-sm:text-xs"],
            o.value === value ? "bg-gray-900 font-medium text-paper" : "text-gray-600 hover:text-gray-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
