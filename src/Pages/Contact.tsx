import ContactForm from "../components/ContactForm"
import { Btn, Crumbs, Eyebrow, Heading, PageHero } from "../components/ui"

const topics: [string, string][] = [["Membership", "Explore becoming part of DOM."], ["Prayer request", "Let us stand with you in prayer."], ["Joining a small group", "Find a community to grow with."], ["Personal Bible Study", "Take your next step in the Word."],
  ["Giving / Making a donation", "Ask about supporting the ministry."], ["Other", "Something else? We’re ready to listen."]]

export default function Contact() {
  return (
    <>
      <PageHero crumb={<Crumbs here="Contact us" />} eyebrow="Get connected with DOM" title="Let’s start a conversation." intro="Questions, prayer or a next step in faith — our team is here to help you connect." />
      <section className="bg-mist">
        <div className="wrap grid items-start gap-10 py-12 lg:grid-cols-[1fr_400px] lg:gap-14">
          <div>
            <Heading>How can we help?</Heading>
            <p className="mt-3 mb-8 text-sm text-muted">All fields are required. Tell us a little about how we can support you.</p>
            <ContactForm />
          </div>
          <aside className="rounded-lg bg-navy p-7 text-white">
            <h2 className="font-display text-[28px]">Find your next step.</h2>
            <p className="mt-2 mb-6 text-sm text-sky-soft">A conversation can open a new door.</p>
            <ul>{topics.map(([t, d]) => <li key={t} className="border-t border-navy-line py-4"><p className="font-semibold">{t}</p><p className="mt-1.5 text-xs text-sky-soft">{d}</p></li>)}</ul>
            <p className="mt-6 text-xs leading-relaxed text-sky-soft">Please do not include payment card details or sensitive financial information.</p>
          </aside>
        </div>
      </section>
      <section className="wrap grid gap-6 py-10 md:grid-cols-3">
        {[["01 / Email", "info@davidowusuministries.co.uk", "mailto:info@davidowusuministries.co.uk", "Write to our ministry team."],
          ["02 / Contact team", "+44 7588 844 373", "tel:+447588844373", "Speak with us about getting connected."],
          ["03 / Ministry WhatsApp", "+254 799 403 242", "https://wa.me/254799403242", "Connect with DOM on WhatsApp."]].map(([label, value, href, note]) => (
          <a key={label} href={href} className="rounded-lg border border-line p-6 hover:shadow-md">
            <Eyebrow>{label}</Eyebrow><p className="my-5 text-lg font-semibold break-words">{value}</p><p className="text-xs text-muted">{note}</p>
          </a>
        ))}
      </section>
      <section className="wrap grid gap-8 py-12 md:grid-cols-2">
        <div><Eyebrow>Our UK office</Eyebrow><Heading className="mt-2">Connect before you visit.</Heading><p className="mt-3 text-muted">Our team can help with location details.</p></div>
        <div>
          <p className="text-lg font-semibold leading-relaxed">Unit 7–13 Argall Avenue<br />United Kingdom</p>
          <p className="mt-3 mb-5 text-sm text-muted">Please contact the team to confirm the address before travelling.</p>
          <Btn to="mailto:info@davidowusuministries.co.uk" tone="soft">Email for location details →</Btn>
        </div>
      </section>
    </>
  )
}
