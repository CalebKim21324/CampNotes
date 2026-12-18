import Image from "next/image"

import { itemUrl } from "@/lib/champions"

/** `src` overrides the icon address, for items newer than data/champions.json's Data Dragon version. */
export default function ItemIcon({ id, name, size = 32, src }: { id: string; name: string; size?: number; src?: string }) {
  return (
    <span className="block shrink-0 overflow-hidden rounded bg-gray-100" style={{ width: size, height: size }} title={name}>
      <Image src={src ?? itemUrl(id)} alt={name} width={size} height={size} className="scale-[1.14]" />
    </span>
  )
}
