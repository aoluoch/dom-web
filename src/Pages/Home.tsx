import { useState } from "react"
import { ChevronLeft, ChevronRight, GraduationCap, HeartHandshake, MessageCircle, Play, UserPlus } from "lucide-react"
import { Link } from "react-router-dom"
import founder from "../assets/founder.webp"
import community from "../assets/community.jpg"
import sermon from "../assets/sermon.jpg"
import ContactForm from "../components/ContactForm"
import { Accent, Btn, CallToAction, Eyebrow, Heading, Photo, RichText } from "../components/ui"
import { nextCohort, useCatalogue } from "../lib/catalogue"
import { cleanTitle, clip, plain, slugify, useEntries } from "../lib/contentful"
import type { JoinLink, Named, Titled } from "../lib/contentful"
import { fmtDay, two } from "../lib/format"

const flags = import.meta.glob<string>("../assets/flags/*.jpg", { eager: true, import: "default", query: "?url" })
const LIVE = "https://zoom.us/j/3091650498"
const services = [
  ["Grace Hour: Strictly Prophetic", "Monday to Sunday", "10.00pm (EAT), 9.00pm (SAST), 8.00pm (BST), 7.00pm (GMT), 3.00pm (EDT), 2.00pm (CDT)"],
  ["Sunday morning service", "Global online service", "9.30am (EAT), 8.30am (SAST), 7.30am (BST), 6.30am (GMT), 2.30am (EDT), 1.30am (CDT)"],
  ["Sunday evening service", "Global online service", "10.00pm (EAT), 9.00pm (SAST), 8.00pm (BST), 7.00pm (GMT), 3.00pm (EDT), 2.00pm (CDT)"],
]
const countries = [["Botswana", "botswana"], ["Canada", "canada"], ["Germany", "germany"], ["Ghana", "ghana"], ["India", "india"], ["Kenya", "kenya"], ["Nigeria", "nigeria"],
  ["Sierra Leone", "siera-leone"], ["South Africa", "south-Africa"], ["St Vincent", "st-vincent"], ["United Arab Emirates", "united-arab-emirates"], ["United Kingdom", "united-kingdom"],
  ["United States", "united-states"], ["Zambia", "zambia"], ["Zimbabwe", "zimbabwe"]]

const Hero = () => (
  <section className="bg-navy text-white lg:grid lg:grid-cols-[1.47fr_1fr]">
    <div className="relative px-5 py-14 sm:px-8 lg:py-16 lg:pr-14 xl:pl-[max(2rem,calc((100vw-1296px)/2))]">
      <span className="inline-block rounded bg-navy-soft px-2.5 py-1.5 text-[11px] font-semibold text-gold">FAITH. PURPOSE. IMPACT.</span>
      <h1 className="mt-6 font-display text-[44px] leading-[1.35] sm:text-[60px] xl:text-[67px]">Maximizing<br />potentials.<br />Raising leaders.</h1>
      <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-sky-soft">Grow in the Word. Discover your purpose. Be equipped to make a lasting difference in your world.</p>
      <div className="mt-9 flex flex-wrap gap-4">
        <Btn to="/institute" tone="gold">Explore DOM Institute →</Btn>
        <Btn to={LIVE} tone="ghost">Join a live service ↗</Btn>
      </div>
      <span className="absolute inset-y-14 right-4 hidden w-1 bg-gold lg:block" aria-hidden="true" />
    </div>
    <div className="flex flex-col justify-end bg-[#e5ecf8]">
      <img src={founder} alt="Apostle Dr. David Owusu" width={800} height={1000} className="mx-auto h-auto max-h-[540px] w-auto max-w-full object-contain" />
      <div className="bg-white px-7 py-5 text-navy">
        <p className="text-xl font-semibold">Apostle Dr. David Owusu</p>
        <p className="mt-1 text-xs text-muted">Founder · David Owusu Ministries International</p>
      </div>
    </div>
  </section>
)

/** The site's forms, one tap from the top of the home page. */
const Forms = () => (
  <section aria-labelledby="forms-heading" className="bg-royal text-white">
    <div className="wrap py-10">
      <h2 id="forms-heading" className="font-display text-[28px] sm:text-[32px]">What would you like to do today?</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {([[UserPlus, "Join DOM", "Fill in the membership form", "/membership#join"], [GraduationCap, "Register for a school", "Choose a school and sign up", "/institute#schools"],
          [HeartHandshake, "Ask for prayer", "Send us your prayer request", "/#contact"], [MessageCircle, "Contact us", "Ask a question or say hello", "/#contact"]] as const).map(([Icon, title, text, to]) => (
          <li key={title}>
            <Link to={to} className="flex h-full items-center gap-4 rounded-lg bg-white p-5 text-navy transition-shadow hover:shadow-xl">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-gold"><Icon size={24} aria-hidden="true" /></span>
              <span className="flex-1"><span className="block font-semibold">{title}</span><span className="mt-1 block text-[13px] text-muted">{text}</span></span>
              <span className="text-xl text-royal" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
)

const Contact = () => (
  <section id="contact" className="scroll-mt-24">
    <div className="wrap grid items-start gap-10 py-14 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
      <div>
        <Eyebrow>Get connected with DOM</Eyebrow>
        <Heading className="mt-2">Send us a message or prayer request.</Heading>
        <p className="mt-5 leading-relaxed text-muted">Fill in the form and it goes straight to our team, who will get back to you.</p>
        <p className="mt-6 text-sm leading-loose">Call <a href="tel:+447411322637" className="font-semibold text-royal hover:underline">+44 7411 322637</a><br />WhatsApp <a href="https://wa.me/254799403242" className="font-semibold text-royal hover:underline">+254 799 403 242</a></p>
      </div>
      <div className="rounded-lg border border-line bg-white p-6 shadow-sm sm:p-8"><ContactForm /></div>
    </div>
  </section>
)

function Institute() {
  const { items = [] } = useEntries<Titled>("domInstitute")
  const catalogue = useCatalogue()
  const featured = catalogue?.find((c) => nextCohort(c))
  const cohort = nextCohort(featured)
  const rest = items.filter((i) => slugify(i.fields.title) !== featured?.slug)
  return (
    <section className="bg-mist">
      <div className="wrap py-14">
        <Eyebrow>Learn with DOM Institute</Eyebrow>
        <Heading className="mt-2">Deepen your faith. Develop your calling.</Heading>
        <div className="mt-3 mb-8 flex flex-wrap justify-between gap-3">
          <p className="text-[15px] text-muted">Explore our schools and take your next step in ministry.</p>
          <Link to="/institute" className="text-[13px] font-semibold text-royal hover:underline">View all courses →</Link>
        </div>
        <div className={`grid gap-6 ${featured ? "lg:grid-cols-2" : ""}`}>
          {featured && cohort && (
            <article className="flex flex-col items-start rounded-[10px] bg-royal p-7 text-white">
              <span className="rounded bg-white px-2.5 py-1.5 text-[11px] font-semibold uppercase text-royal">Upcoming · {cohort.name}</span>
              <h3 className="mt-6 max-w-xs font-display text-[37px] leading-snug">{featured.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-sky-soft">{featured.summary}</p>
              <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-4 pt-7">
                <p className="text-[11px] font-semibold uppercase text-gold">Starts {fmtDay(cohort.starts_on)}</p>
                <Btn to={`/institute/${featured.slug}`} tone="light">View course →</Btn>
              </div>
            </article>
          )}
          <ul className="flex flex-col gap-3">
            {rest.map((school, i) => (
              <li key={school.id} className="flex-1">
                <Link to={`/institute/${slugify(school.fields.title)}`} className="flex h-full items-center gap-6 rounded-[7px] bg-white px-6 py-5 hover:bg-ice">
                  <span className="text-[15px] font-medium text-royal">{two(i + (featured ? 2 : 1))}</span>
                  <span className="flex-1">
                    <span className="block text-[19px] font-semibold">{cleanTitle(school.fields.title)}</span>
                    <span className="mt-1 block text-xs text-muted">Explore the school · Register your interest</span>
                  </span>
                  <span className="text-2xl text-royal" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {cohort && !cohort.dates_confirmed && <p className="mt-6 text-xs text-muted">Application dates for {cohort.name} will be confirmed by the institute.</p>}
      </div>
    </section>
  )
}

function OnlineGathering() {
  const entry = useEntries<JoinLink>("joiningLinkHome").items?.[0]?.fields
  if (!entry) return null
  return (
    <section className="wrap grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16">
      <Photo asset={entry.image} width={1000} alt={entry.image?.fields?.title ?? "Online service"} maxHeight={600} />
      <div>
        <Eyebrow>Worship with us online</Eyebrow>
        <Heading className="mt-2 mb-5">{entry.title}</Heading>
        <RichText doc={entry.description} />
        {entry.link && <Btn to={entry.link} className="mt-3">Join us live ↗</Btn>}
      </div>
    </section>
  )
}

const LiveServices = () => (
  <section className="bg-navy text-white">
    <div className="wrap py-14">
      <Eyebrow gold>Join a live service</Eyebrow>
      <Heading className="mt-2">Wherever you are, there is a seat for you.</Heading>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {services.map(([name, when, times]) => (
          <div key={name} className="rounded-lg bg-navy-soft p-6">
            <h3 className="text-lg font-semibold">{name}</h3>
            <p className="mt-1 text-[11px] font-semibold uppercase text-gold">{when}</p>
            <p className="mt-4 text-sm leading-relaxed text-sky-soft">{times}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Btn to={LIVE} tone="gold">Join live on Zoom ↗</Btn>
        <p className="text-sm text-sky-soft">Meeting ID <strong className="text-white">3091650498</strong> · Password <strong className="text-white">DOMHOUR</strong></p>
      </div>
      <h3 className="mt-12 border-t border-navy-line pt-8 text-lg font-semibold">Present in these countries, and expanding</h3>
      <ul className="mt-5 grid grid-cols-3 gap-x-5 gap-y-6 sm:grid-cols-5 lg:grid-cols-8">
        {countries.map(([name, code]) => (
          <li key={code} className="text-xs text-sky-soft">
            <span className="mb-2 flex h-10 items-center"><img src={flags[`../assets/flags/${code}.jpg`]} alt="" loading="lazy" className="h-9 w-auto rounded-sm" /></span>{name}
          </li>
        ))}
      </ul>
    </div>
  </section>
)

function Departments() {
  const { items = [] } = useEntries<Titled>("department")
  const chosen = ["DOM Care", "DOM Mission", "DOM Future Generation", "DOM Bible Study Fellowship"]
    .map((n) => items.find((i) => cleanTitle(i.fields.title) === n)).filter((i) => i !== undefined)
  return (
    <section className="bg-mist">
      <div className="wrap py-12">
        <Eyebrow>Put your faith into action</Eyebrow>
        <div className="mt-2 mb-7 flex flex-wrap items-end justify-between gap-3">
          <Heading>There is a place for you here.</Heading>
          <Link to="/departments" className="text-[13px] font-semibold text-royal hover:underline">Explore our ministries →</Link>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {chosen.map((d) => (
            <li key={d.id}>
              <Link to={`/departments/${d.id}`} className="block h-full overflow-hidden rounded-md bg-white hover:shadow-md">
                <Photo asset={d.fields.image} width={640} alt="" className="rounded-none [&>img]:max-w-none! [&>img]:rounded-none" />
                <span className="block p-5">
                  <span className="block text-[17px] font-semibold">{cleanTitle(d.fields.title)}</span>
                  <span className="mt-2 block text-[13px] leading-relaxed text-muted">{clip(plain(d.fields.description), 90)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Sermon() {
  const [playing, setPlaying] = useState(false)
  const title = "The Ten Deceptions Of The Devil – DAY 8"
  return (
    <section className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <div className="aspect-video overflow-hidden rounded-lg bg-navy">
        {playing ? (
          <iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/y_UVGBUMSLo?autoplay=1" title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label={`Play sermon: ${title}`} className="group relative h-full w-full">
            <img src={sermon} alt="" loading="lazy" className="h-full w-full object-contain" />
            <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-royal shadow-lg transition-transform group-hover:scale-105"><Play className="ml-1 fill-current" /></span>
          </button>
        )}
      </div>
      <div>
        <Eyebrow>YouTube sermon</Eyebrow>
        <Heading className="mt-2">{title}</Heading>
        <div className="mt-6 flex flex-wrap gap-4">
          <Btn to="https://youtu.be/y_UVGBUMSLo">Go to sermon ↗</Btn>
          <Btn to="https://www.youtube.com/@prophetdavidowusu4328" tone="soft">Subscribe on YouTube ↗</Btn>
        </div>
      </div>
    </section>
  )
}

function Testimonials() {
  const { items = [] } = useEntries<Named>("testimonals")
  const [at, setAt] = useState(0)
  if (!items.length) return null
  const go = (step: number) => setAt((at + step + items.length) % items.length)
  return (
    <section className="bg-mist">
      <div className="wrap py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>DOM testimonials</Eyebrow><Heading className="mt-2">Stories of answered prayer.</Heading></div>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Previous testimonial" onClick={() => go(-1)} className="rounded-md bg-white p-3 hover:bg-ice"><ChevronLeft size={18} /></button>
            <span className="text-sm text-muted">{at + 1} / {items.length}</span>
            <button type="button" aria-label="Next testimonial" onClick={() => go(1)} className="rounded-md bg-white p-3 hover:bg-ice"><ChevronRight size={18} /></button>
          </div>
        </div>
        {/* Every card shares one grid cell, so all of them are as tall as the longest story. */}
        <div aria-live="polite" className="grid">
          {items.map(({ fields }, i) => (
            <figure key={i} className={`col-start-1 row-start-1 grid content-center items-center gap-8 rounded-lg bg-white p-7 md:grid-cols-[260px_1fr] md:p-10 ${i === at ? "" : "invisible"}`}>
              <Photo asset={fields.image} width={520} alt={fields.name} maxHeight={300} className="h-[300px]" />
              <div>
                <blockquote className="text-[17px] leading-relaxed text-muted">“{plain(fields.description)}”</blockquote>
                <figcaption className="mt-5 font-semibold">{fields.name}</figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Forms />
      <section className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <Eyebrow>One ministry. A shared purpose.</Eyebrow>
          <Heading className="mt-2">Rooted in faith.<br />Reaching the world.</Heading>
        </div>
        <div className="grid gap-8 pt-3 sm:grid-cols-3">
          {[["Grow", "Biblical teaching for everyday life."], ["Connect", "A global community of believers."], ["Lead", "Equipped to serve with purpose."]].map(([t, d]) => (
            <div key={t}><Accent /><h3 className="text-xl font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></div>
          ))}
        </div>
      </section>
      <Institute />
      <section className="wrap grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-20">
        <img src={community} alt="Our ministry community in worship" width={1599} height={900} loading="lazy" className="h-auto w-full rounded-[9px]" />
        <div>
          <Eyebrow>Welcome to DOM International</Eyebrow>
          <Heading className="mt-2">A place to belong.<br />A purpose to live.</Heading>
          <p className="mt-5 max-w-xl leading-relaxed text-muted">We are an interdenominational ministry bringing people together through prayer, teaching and discipleship. Our heart is to help you grow in faith and use your gifts to serve God and others.</p>
          <Link to="/about" className="mt-6 inline-block text-sm font-semibold text-royal hover:underline">Discover our story →</Link>
        </div>
      </section>
      <LiveServices />
      <OnlineGathering />
      <Departments />
      <Sermon />
      <Testimonials />
      <Contact />
      <CallToAction eyebrow="Your next step starts here" title="Grow with a community that believes in you." text="Join a live service, explore a course, or connect with our team." action="I’m new here" to="/membership" />
    </>
  )
}
