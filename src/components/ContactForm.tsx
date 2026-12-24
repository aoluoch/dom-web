import WebsiteForm, { PHONE } from "./WebsiteForm"
import { Input, Select, TextArea } from "./ui"

const topics = ["Membership", "Prayer request", "Joining a small group", "Personal Bible Study", "Giving / Making a donation", "Other"]

/** Shared by the home and contact pages; messages arrive in the administrator inbox. */
export default function ContactForm() {
  return (
    <WebsiteForm submitLabel="Send message" done="Your message is with our team and we will get back to you as soon as possible."
      build={(v) => ({ form_type: "contact", full_name: v.name, email: v.email, phone: v.phone, subject: v.topic, message: v.message })}>
      <Input label="Name" name="name" autoComplete="name" placeholder="Your full name" maxLength={160} required />
      <Input label="Phone No" name="phone" placeholder="Include your country code" required {...PHONE} />
      <Input label="Email Address" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required className="sm:col-span-2" />
      <Select label="Topic" name="topic" options={topics} placeholder="Choose a topic" required className="sm:col-span-2" />
      <TextArea label="Message" name="message" placeholder="How can we help you connect with DOM?" maxLength={5000} required className="sm:col-span-2" />
    </WebsiteForm>
  )
}
