import { ChevronRight, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import Logo from "../assets/logo@2x2.png"
import { cleanTitle, useEntries } from "../lib/contentful"
import type { Titled } from "../lib/contentful"

const Column = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h2 className="mb-6 font-footer-head text-xl font-extrabold text-[#252d3a]">{title}</h2>
    <ul className="space-y-3.5">{children}</ul>
  </div>
)
const Item = ({ to, children }: { to: string; children: ReactNode }) => {
  const inner = <><ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{children}</>
  const cls = "inline-flex items-center gap-1 text-lg hover:text-royal"
  return <li>{to.startsWith("/") ? <Link to={to} className={cls}>{inner}</Link> : <a href={to} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>}</li>
}
const Detail = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <li className="flex items-start gap-3.5"><span className="mt-1 shrink-0">{icon}</span><span className="break-words">{children}</span></li>
)
const footerDepartments = ["DOM Care", "DOM Media", "DOM Mission", "DOM Publishing", "DOM Future Generation"]

export default function Footer() {
  const { items } = useEntries<Titled>("department")
  const small = { size: 17, "aria-hidden": true } as const
  return (
    <footer className="border-t border-line bg-[#f9fafb] font-footer text-[#4d5664]">
      <div className="wrap py-12">
        <img src={Logo} alt="David Owusu Ministries" width={212} height={32} className="mb-7 h-auto w-[190px]" />
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <Column title="Departments">
            {footerDepartments.map((name) => {
              const match = items?.find((d) => cleanTitle(d.fields.title) === name)
              return <Item key={name} to={match ? `/departments/${match.id}` : "/departments"}>{name}</Item>
            })}
          </Column>
          <Column title="Quick Links">
            <Item to="/membership">Join DOM</Item>
            <Item to="/institute#schools">Register for a School</Item>
            <Item to="/blog">Blog</Item>
            <Item to="/events">Events</Item>
            <Item to="/about">About DOM</Item>
            <Item to="/contact">Get In Touch</Item>
          </Column>
          <Column title="Get in touch">
            <Detail icon={<MapPin {...small} />}>Unit 7-13 Argall Avenue,<br />E9 107 7QE, United Kingdom.</Detail>
            <Detail icon={<Phone {...small} />}><a href="tel:+447411322637" className="hover:text-royal">Call Us: +44 7411 322637</a></Detail>
            <Detail icon={<MessageCircle {...small} />}><a href="https://wa.me/254799403242" className="hover:text-royal">Whatsapp: +254 799 403 242</a></Detail>
            <Detail icon={<Mail {...small} />}>Email:<br /><a href="mailto:info@davidowusuministries.co.uk" className="hover:text-royal">info@davidowusuministries.co.uk</a></Detail>
          </Column>
          <Column title="Connect With Us">
            <Detail icon={<Facebook size={19} className="text-blue-600" aria-hidden="true" />}><a href="https://www.facebook.com/prophetdavidowusu" target="_blank" rel="noopener noreferrer" className="hover:text-royal">Facebook</a></Detail>
            <Detail icon={<Instagram size={19} className="text-pink-600" aria-hidden="true" />}><a href="https://www.instagram.com/prophdavidowusu/" target="_blank" rel="noopener noreferrer" className="hover:text-royal">Instagram</a></Detail>
            <Detail icon={<Youtube size={19} className="text-red-600" aria-hidden="true" />}><a href="https://www.youtube.com/@prophetdavidowusu4328" target="_blank" rel="noopener noreferrer" className="hover:text-royal">Youtube</a></Detail>
          </Column>
        </div>
      </div>
      <div className="bg-royal px-5 py-4 text-center text-white">
        Copyright © {new Date().getFullYear()} All Rights Reserved by David Owusu Ministries. <Link to="/privacy" className="underline underline-offset-2">Privacy notice</Link> · <Link to="/terms" className="underline underline-offset-2">Terms and conditions</Link>
      </div>
    </footer>
  )
}
