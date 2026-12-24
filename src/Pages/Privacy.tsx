import type { ReactNode } from "react"
import { Crumbs, PageHero } from "../components/ui"

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-9"><h2 className="mb-3 text-xl font-semibold">{title}</h2><div className="space-y-3 leading-relaxed text-muted">{children}</div></section>
)

/** Describes only what this website actually does. The ministry should review it before launch. */
export default function Privacy() {
  return (
    <>
      <PageHero crumb={<Crumbs here="Privacy notice" />} eyebrow="Your information" title="Privacy notice" intro="What this website collects, why, and who can see it." />
      <div className="wrap max-w-4xl! py-14">
        <Part title="What we collect">
          <p>When you use a form we store what you enter: your name, contact details, your message or prayer request and, for membership and course forms, details such as date of birth, gender, location and ministry background.</p>
          <p>Students and staff also have a portal account with an email address, a protected password, course enrolment and learning progress.</p>
        </Part>
        <Part title="Why we use it"><p>To answer your enquiry, follow up your membership registration, consider your course application, and run the courses you join.</p></Part>
        <Part title="Who can see it">
          <p>Website forms and course applications are visible only to DOM administrators. Teachers see the names, email addresses and progress of students in their own classes. Students see only their own records.</p>
          <p>We use service providers to run the site: Supabase stores forms and portal data, Contentful holds public website content, and some pages load images or video from FlagCDN, Google Fonts and YouTube.</p>
        </Part>
        <Part title="Cookies and storage"><p>The portal keeps you signed in using your browser’s own storage. It is cleared when you sign out, or when you close the tab unless you chose “Keep me signed in”.</p></Part>
        <Part title="Your choices"><p>To see, correct or delete your information, email <a className="text-royal underline" href="mailto:info@davidowusuministries.co.uk">info@davidowusuministries.co.uk</a>.</p></Part>
      </div>
    </>
  )
}
