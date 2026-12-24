import { useEffect, useState } from "react"
import { Menu, X } from "lucide-react"
import { Link, NavLink, useLocation } from "react-router-dom"
import Logo from "../assets/logo@2x2.png"
import { nextCohort, useCatalogue } from "../lib/catalogue"
import { fmtDay } from "../lib/format"
import { Btn } from "./ui"

const links: [string, string][] = [
  ["About us", "/about"], ["Ministries", "/departments"], ["DOM Institute", "/institute"], ["Events", "/events"], ["Blog", "/blog"], ["Contact us", "/contact"],
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const course = useCatalogue()?.find((c) => nextCohort(c))
  const cohort = nextCohort(course)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("keydown", close)
    return () => document.removeEventListener("keydown", close)
  }, [open])

  return (
    <>
      {pathname === "/" && course && cohort && (
        <div className="bg-royal text-xs font-medium text-white">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2.5">
            <span>DOM INSTITUTE / {course.title} · {cohort.name} starts {fmtDay(cohort.starts_on)}</span>
            <Link to={`/institute/${course.slug}`} className="font-semibold hover:underline">Explore the course →</Link>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-50 border-b border-line bg-white">
        <nav aria-label="Main" className="wrap flex h-20 items-center justify-between gap-6 lg:h-24">
          <Link to="/" className="shrink-0"><img src={Logo} alt="David Owusu Ministries, home" width={212} height={32} className="h-auto w-[150px] sm:w-[212px]" /></Link>
          <ul className="hidden items-center gap-7 xl:flex">
            {links.map(([name, to]) => (
              <li key={to}>
                <NavLink to={to} className={({ isActive }) =>
                  `border-b-2 pb-2 text-[13px] hover:text-royal ${isActive ? "border-gold font-semibold" : "border-transparent"}`}>{name}</NavLink>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3">
            <Btn to="/membership" tone="gold" className="whitespace-nowrap max-sm:min-h-10 max-sm:px-3 max-sm:py-2">I’m new</Btn>
            <div className="hidden xl:block"><Btn to="/portal" className="whitespace-nowrap">Student portal ↗</Btn></div>
          <button type="button" className="rounded-md p-2 xl:hidden" onClick={() => setOpen(!open)}
            aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </nav>
        {open && (
          <div id="mobile-menu" className="absolute inset-x-0 top-full max-h-[80vh] overflow-y-auto border-t border-line bg-white shadow-xl xl:hidden">
            <ul className="wrap space-y-1 py-5">
              {[...links, ["Join DOM / Membership", "/membership"], ["Register for a school", "/institute#schools"]].map(([name, to]) => (
                <li key={to}>
                  <NavLink to={to} className={({ isActive }) => `block rounded-md px-3 py-3 ${isActive ? "bg-ice font-semibold" : "hover:bg-mist"}`}>{name}</NavLink>
                </li>
              ))}
              <li className="pt-3"><Btn to="/portal" className="w-full">Student portal ↗</Btn></li>
            </ul>
          </div>
        )}
      </header>
    </>
  )
}
