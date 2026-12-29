import { cn } from "@/lib/utils"

/** On each option of a switch: it can be tapped over the switch's full height, 42px, and not just where it's drawn. */
export const tall = "relative before:absolute before:inset-x-0 before:-inset-y-[5px]"

/** Switch between a few options. */
export default function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex shrink-0 rounded-lg border bg-paper/70 p-1 backdrop-blur", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            tall,
            "h-8 whitespace-nowrap rounded px-3.5 text-sm transition-colors",
            o.value === value ? "bg-gray-900 font-medium text-paper" : "text-gray-600 hover:text-gray-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
