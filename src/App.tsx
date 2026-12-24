import { Suspense, lazy, useEffect } from "react"
import { BrowserRouter, Outlet, Route, Routes, useLocation } from "react-router-dom"
import Footer from "./components/Footer"
import Navbar from "./components/Navbar"
import { Btn, Notice } from "./components/ui"
import About from "./Pages/About"
import ApplicationStatus from "./Pages/ApplicationStatus"
import Apply from "./Pages/Apply"
import Blog from "./Pages/Blog"
import Contact from "./Pages/Contact"
import Departments from "./Pages/Departments"
import { BlogDetail, DepartmentDetail, EventDetail } from "./Pages/Details"
import Events from "./Pages/Events"
import Home from "./Pages/Home"
import Institute from "./Pages/Institute"
import Membership from "./Pages/Membership"
import Privacy from "./Pages/Privacy"
import School from "./Pages/School"
import Terms from "./Pages/Terms"

// Visitors to the public site never download the portal.
const Portal = lazy(() => import("./portal/Portal"))

function ScrollToTop() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    // Section links such as /institute#schools. Content above can still be loading, so settle once more.
    const section = () => (/^#[a-z]+$/.test(hash) ? document.getElementById(hash.slice(1)) : null)
    if (!section()) { window.scrollTo({ top: 0, behavior: "instant" }); return }
    section()?.scrollIntoView()
    const again = setTimeout(() => section()?.scrollIntoView(), 900)
    const cancel = () => clearTimeout(again)
    window.addEventListener("wheel", cancel, { once: true })
    window.addEventListener("touchstart", cancel, { once: true })
    return () => { cancel(); window.removeEventListener("wheel", cancel); window.removeEventListener("touchstart", cancel) }
  }, [pathname, hash, key])
  return null
}
const Website = () => (
  <div className="flex min-h-screen flex-col"><Navbar /><main className="flex-grow"><Outlet /></main><Footer /></div>
)
const NotFound = () => (
  <div className="wrap py-28 text-center"><h1 className="font-display text-4xl">This page doesn’t exist.</h1><p className="my-5 text-muted">It may have been moved.</p><Btn to="/">Back to home</Btn></div>
)

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/portal/*" element={<Suspense fallback={<div className="p-10"><Notice>Opening the portal…</Notice></div>}><Portal /></Suspense>} />
        <Route element={<Website />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/departments/:id" element={<DepartmentDetail />} />
          <Route path="/institute" element={<Institute />} />
          <Route path="/institute/:slug" element={<School />} />
          <Route path="/institute/:slug/apply" element={<Apply />} />
          <Route path="/application" element={<ApplicationStatus />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
