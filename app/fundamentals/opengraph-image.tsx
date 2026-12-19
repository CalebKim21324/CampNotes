import { ImageResponse } from "next/og"

import { Fireflies, fonts, PageCard, Scene } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Jungle fundamentals on Camp Notes"

export default function Image() {
  const aside = (
    <>
      <Scene left={660} top={44} width={480} height={540} opacity={0.85} />
      <Fireflies only={[0, 1, 2, 3, 4, 7]} />
    </>
  )
  return new ImageResponse(
    <PageCard title="Jungle fundamentals" line="What to get right every game, whichever champion you play." aside={aside} />,
    { ...size, fonts },
  )
}
