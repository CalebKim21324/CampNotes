import type { Metadata } from "next"
import Link from "next/link"

import { LegalPage, Section } from "@/components/legal-page"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Terms of Service", "The terms for using Camp Notes.", { siteCard: true })

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="January 1, 2027"
      lead="Camp Notes is free to use. By using it, you agree to these terms."
    >
      <Section title="Using Camp Notes">
        <p>
          You can use Camp Notes for your own play and learning. Please don&apos;t try to disrupt the site, overload it
          with automated requests, or get around how it works.
        </p>
      </Section>

      <Section title="Stats and guides are guidance, not guarantees">
        <p>
          Tier lists and champion stats are estimates from a sample of ranked and pro games, and guides are one
          player&apos;s experience. Both can be wrong or out of date, especially early in a patch. Camp Notes is provided
          as is, without warranties of any kind.
        </p>
      </Section>

      <Section title="Our content">
        <p>
          The guides and other writing on Camp Notes are Caleb Kim&apos;s. Please don&apos;t republish them without
          permission.
        </p>
      </Section>

      <Section title="Credits">
        <p>
          Pro match data and players&apos; titles come from <a href="https://lol.fandom.com">Leaguepedia</a>, under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>. Solo queue stats come from the{" "}
          <a href="https://developer.riotgames.com">Riot Games API</a>. Pro headshots are by the LCK and Riot Games, and the
          others are from Leaguepedia and the streamers&apos; own channels.
        </p>
      </Section>

      <Section title="Riot Games">
        <p>
          Camp Notes isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or
          anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated
          properties are trademarks or registered trademarks of Riot Games, Inc. Game data and images come from the Riot
          Games API and Data Dragon.
        </p>
      </Section>

      <Section title="Privacy">
        <p>
          See the <Link href="/privacy">Privacy Policy</Link> for what the site collects. In short: no accounts, no ads,
          no cookies, and an anonymous visitor count.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          These terms may change as Camp Notes grows. The date at the top shows the last update. Questions? Reach Caleb
          Kim through <a href="https://kimcaleb.com">kimcaleb.com</a>.
        </p>
      </Section>
    </LegalPage>
  )
}
