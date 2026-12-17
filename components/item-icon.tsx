import Image from "next/image"

import { itemUrl } from "@/lib/champions"

export default function ItemIcon({ id, name, size = 32 }: { id: string; name: string; size?: number }) {
  return (
    <span className="block shrink-0 overflow-hidden rounded bg-gray-100" style={{ width: size, height: size }} title={name}>
      <Image src={itemUrl(id)} alt={name} width={size} height={size} className="scale-[1.14]" />
    </span>
  )
}
