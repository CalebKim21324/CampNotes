/** A player's name in every Riot game: in "Name#TAG" the part after the # is the tag. */
export interface RiotId {
  name: string
  tag: string
}

export type Region = "na"

export const riotIdText = ({ name, tag }: RiotId) => `${name}#${tag}`
