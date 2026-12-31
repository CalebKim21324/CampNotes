import type { Metadata } from "next"
import Link from "next/link"

import { LegalPage, Section } from "@/components/legal-page"
import { ASK_IS_OPEN } from "@/lib/drafts"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Privacy Policy", "What Camp Notes collects: no accounts, no ads, no analytics, no cookies.", {
  siteCard: true,
})

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={ASK_IS_OPEN ? "December 31, 2026" : "December 17, 2026"}
      lead="Camp Notes has no accounts, no ads, no analytics and no cookies. Here is everything the site touches."
    >
      <Section title="What your browser keeps">
        <p>
          If you switch between light and dark mode, your browser remembers the choice in its local storage, so the next
          page opens the same way. Nothing is sent to us, and clearing your browser data removes it.
        </p>
        {ASK_IS_OPEN && (
          <p>
            A question you type on the homepage is kept in that browser tab for as long as it takes to open the Ask page,
            and then removed.
          </p>
        )}
      </Section>

      <Section title="What our hosting sees">
        <p>
          Camp Notes is hosted on Vercel. Like any web server, it handles request details such as your IP address and
          browser type to deliver pages and keep the site secure. We don&apos;t use them to track you. See{" "}
          <a href="https://vercel.com/legal/privacy-policy">Vercel&apos;s privacy policy</a>.
        </p>
      </Section>

      {ASK_IS_OPEN && (
        <Section title="Ask Camp Notes">
          <p>
            When you ask a question, it goes to Claude, an AI made by Anthropic, together with the last few questions and
            answers of that chat. Please don&apos;t put anything private in it. We don&apos;t save your questions, and the
            chat is gone when you leave the page. Anthropic normally deletes them{" "}
            <a href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data">
              within 30 days
            </a>{" "}
            and{" "}
            <a href="https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training">
              doesn&apos;t train its models on them
            </a>
            .
          </p>
          <p>
            To share Ask fairly, we count how many questions come from each IP address in a day. The count is only kept in
            memory, and starts again every day.
          </p>
        </Section>
      )}

      <Section title="Images from Riot Games">
        <p>
          Champion, item and rune images load from Riot Games&apos; servers, so your browser connects to Riot to fetch
          them. <a href="https://www.riotgames.com/en/privacy-notice">Riot&apos;s privacy notice</a> covers those
          requests.
        </p>
      </Section>

      <Section title="Data from the Riot Games API">
        <p>
          To build the tier lists and champion stats, we read ranked games from the Riot Games API. We keep only totals
          for each champion: games, wins, bans, and how often each rune page, item and skill order is used. We don&apos;t
          store or show other players&apos; names, Riot IDs or match histories.
        </p>
        <p>
          The <Link href="/about">About page</Link> shows the site owner&apos;s own rank and most-played champions.
        </p>
        <p>If we add a player lookup, this policy will be updated before it goes live.</p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about your data? Reach Caleb Kim through <a href="https://kimcaleb.com">kimcaleb.com</a>.
        </p>
      </Section>
    </LegalPage>
  )
}
