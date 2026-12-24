import type { ReactNode } from "react"
import { LEGAL_DATE } from "../lib/legal"
import { Crumbs, PageHero } from "./ui"

export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-10">
    <h2 className="mb-3 text-xl font-semibold">{title}</h2>
    <div className="space-y-3 leading-relaxed text-muted [&_a]:text-royal [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold [&_strong]:text-navy [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
  </section>
)
export const LegalPage = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => (
  <>
    <PageHero crumb={<Crumbs here={title} />} eyebrow={`Last updated ${LEGAL_DATE}`} title={title} intro={intro} />
    <div className="wrap max-w-4xl! py-14">{children}</div>
  </>
)
