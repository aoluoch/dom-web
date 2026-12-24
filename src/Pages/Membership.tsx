import { Link } from "react-router-dom"
import community from "../assets/community.jpg"
import WebsiteForm, { PHONE } from "../components/WebsiteForm"
import { Accent, Btn, CallToAction, Crumbs, Eyebrow, Heading, Input, PageHero, Select, TextArea } from "../components/ui"
import { countries } from "../lib/countries"
import { two } from "../lib/format"

export default function Membership() {
  return (
    <>
      <PageHero crumb={<Crumbs here="Membership" />} eyebrow="Join DOM" title={<>Your journey.<br />Our community.</>} intro="Take a step toward connection, discipleship and a shared purpose."
        aside={<img src={community} alt="Worshippers with raised hands" width={1599} height={900} className="h-auto w-full rounded-lg" />}>
        <Btn to="#join" tone="gold">Connect with DOM ↓</Btn>
      </PageHero>
      <section className="wrap grid gap-8 py-12 md:grid-cols-3">
        {[["Belong", "Connect with a community of believers who share a heart for faith and purpose."], ["Grow", "Deepen your walk through prayer, teaching and discipleship."], ["Serve", "Discover ways to use your gifts to make a difference in your community."]].map(([t, d]) => (
          <div key={t}><Accent /><h2 className="text-xl font-semibold">{t}</h2><p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{d}</p></div>
        ))}
      </section>
      <section id="join" className="scroll-mt-24 bg-mist">
        <div className="wrap grid items-start gap-10 py-12 lg:grid-cols-[360px_1fr] lg:gap-20">
          <div>
            <Eyebrow>Your next step</Eyebrow>
            <Heading className="mt-2">Let’s get<br />to know you.</Heading>
            <p className="mt-6 leading-relaxed text-muted">Share your details so you can connect with David Owusu Ministries. They go straight to our team.</p>
            <div className="mt-9 rounded-lg bg-royal p-6 text-white">
              <h3 className="text-lg font-semibold">Looking for a course?</h3>
              <p className="mt-3 text-sm leading-relaxed text-sky-soft">Ministry membership is separate from institute enrollment. Visit DOM Institute to explore courses and application periods.</p>
              <Link to="/institute" className="mt-5 inline-block text-xs font-semibold text-gold hover:underline">Explore DOM Institute →</Link>
            </div>
            <p className="mt-9 text-xs leading-relaxed text-muted">Your privacy matters. Share only what you’re comfortable sharing in the optional prayer request.</p>
            <Link to="/privacy" className="mt-4 inline-block text-xs font-semibold text-royal hover:underline">Read our privacy notice →</Link>
          </div>
          <div className="card p-6 sm:p-7">
            <h2 className="text-2xl font-semibold">Your Details</h2>
            <p className="mt-3 mb-6 text-xs text-muted">Fields marked * are required.</p>
            <WebsiteForm submitLabel="Send registration" done="Your membership registration is with our team, who will be in touch to welcome you."
              build={(v) => ({ form_type: "membership", full_name: v.name, email: v.email, phone: v.phone, subject: "Membership registration", message: v.prayer || undefined,
                data: { Gender: v.gender, "Date of birth": v.dob, Country: v.country, "City / town": v.city } })}>
              <Input label="Full Name" name="name" autoComplete="name" placeholder="Your full name" maxLength={160} required className="sm:col-span-2" />
              <Select label="Gender" name="gender" options={["Female", "Male"]} placeholder="Select gender" required />
              <Input label="Date of Birth" name="dob" type="date" autoComplete="bday" max={new Date().toISOString().slice(0, 10)} required hint="Please enter a date in the past." />
              <Input label="Email Address" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required className="sm:col-span-2" />
              <Input label="Phone No" name="phone" placeholder="Include your country code" required className="sm:col-span-2" {...PHONE} />
              <Select label="Country" name="country" options={countries.map(([n]) => n)} placeholder="Select your country" required />
              <Input label="City/Town" name="city" placeholder="Your city or town" maxLength={120} required />
              <TextArea label="Prayer Request (optional)" name="prayer" placeholder="Is there anything you would like us to pray with you about?" maxLength={5000} className="sm:col-span-2" />
            </WebsiteForm>
          </div>
        </div>
      </section>
      <section className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1.6fr]">
        <div><Eyebrow>What happens next</Eyebrow><Heading className="mt-2">A simple next step.</Heading><p className="mt-3 text-muted">A connection begins with a conversation.</p></div>
        <ol className="grid gap-8 pt-4 sm:grid-cols-3">
          {[["Send your details", "Check your contact information and any prayer request."], ["We receive them", "Your registration goes directly to our ministry team."], ["Stay connected", "Speak with our team about your next step with DOM."]].map(([t, d], i) => (
            <li key={t}><span className="text-xs font-semibold text-royal">{two(i + 1)}</span><h3 className="mt-3 font-semibold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{d}</p></li>
          ))}
        </ol>
      </section>
      <CallToAction eyebrow="You are welcome here" title="Still exploring? Let’s connect." text="Our team can help you find the next step that’s right for you." action="Talk to our team" to="/contact" />
    </>
  )
}
