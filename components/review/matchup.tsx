import Portrait from "@/components/portrait"

/** Your champion with the enemy jungler tucked into the corner. */
export default function Matchup({ champion, foe, size }: { champion: string; foe: string; size: number }) {
  return (
    <span className="relative shrink-0">
      <Portrait id={champion} size={size} />
      <span className="absolute -bottom-2 -right-2 rounded-[6px] bg-paper p-0.5">
        <Portrait id={foe} size={Math.round(size * 0.44)} />
      </span>
    </span>
  )
}
