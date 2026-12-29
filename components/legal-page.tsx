import { PageTransition } from "@/components/motion"

/** Layout for the Terms and Privacy pages: a title, the date they last changed, then short sections. */
export function LegalPage({ title, updated, lead, children }: { title: string; updated: string; lead: string; children: React.ReactNode }) {
  return (
    <PageTransition>
      <article className="max-w-2xl">
        <h1 className="text-[1.625rem] sm:text-[2rem]">{title}</h1>
        <p className="mt-3 text-sm text-gray-500">Last updated {updated}</p>
        <p className="mt-8 text-base leading-relaxed text-gray-700">{lead}</p>
        <div className="mt-12 space-y-10">{children}</div>
      </article>
    </PageTransition>
  )
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg sm:text-xl">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-gray-600 [&_a]:text-gray-900 [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
    </section>
  )
}
