"use client"

import Image, { type ImageProps } from "next/image"
import { useState } from "react"

interface ClientImageProps extends Omit<ImageProps, "onError"> {
  fallbackSrc?: string
}

export function ClientImage({ src, alt, fallbackSrc = "/placeholder.svg", ...props }: ClientImageProps) {
  const [imgSrc, setImgSrc] = useState(src)

  return (
    <Image
      {...props}
      src={imgSrc || "/placeholder.svg"}
      alt={alt}
      onError={() => {
        setImgSrc(fallbackSrc)
      }}
    />
  )
}
