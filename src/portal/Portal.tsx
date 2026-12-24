import { useEffect, useState } from "react"
import type { ReactElement } from "react"
import { Bell, BookOpen, Calendar, CircleHelp, FileText, GraduationCap, Inbox, LayoutGrid, Menu, MessageSquare, ShieldCheck, Users, X } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom"
import Logo from "../assets/logo@2x2.png"
import { supabase } from "../lib/supabase"
import type { Role } from "../lib/types"
import { AdminOverview, Admissions, CourseEditor, Graduation, MessageInbox, People } from "./admin"
import { AuthProvider, useProfile } from "./auth"
import { Account, Schedule, Support } from "./common"
import Gate from "./gate"
import { Classroom, MyApplications, StudentCourses, StudentDashboard, StudentMessages } from "./student"
import { TeacherClass, TeacherClasses, TeacherOverview, TeacherResources, TeacherStudents } from "./teacher"

type Item = { path: string; label: string; icon: LucideIcon; page: ReactElement; child?: [path: string, page: ReactElement] }
const menus: Record<Role, Item[]> = {
  student: [
    { path: "", label: "Dashboard", icon: LayoutGrid, page: <StudentDashboard /> },
    { path: "courses", label: "My courses", icon: BookOpen, page: <StudentCourses />, child: ["courses/:cohortId", <Classroom />] },
    { path: "applications", label: "My applications", icon: FileText, page: <MyApplications /> },
    { path: "schedule", label: "Class schedule", icon: Calendar, page: <Schedule /> },
    { path: "messages", label: "Messages", icon: MessageSquare, page: <StudentMessages /> },
  ],
  teacher: [
    { path: "", label: "Overview", icon: LayoutGrid, page: <TeacherOverview /> },
    { path: "classes", label: "My classes", icon: BookOpen, page: <TeacherClasses />, child: ["classes/:cohortId", <TeacherClass />] },
    { path: "resources", label: "Learning resources", icon: FileText, page: <TeacherResources /> },
    { path: "students", label: "Students", icon: Users, page: <TeacherStudents /> },
    { path: "schedule", label: "Class schedule", icon: Calendar, page: <Schedule /> },
  ],
  admin: [
    { path: "", label: "Overview", icon: LayoutGrid, page: <AdminOverview /> },
    { path: "messages", label: "Website messages", icon: Inbox, page: <MessageInbox /> },
    { path: "admissions", label: "Admissions", icon: FileText, page: <Admissions /> },
    { path: "courses", label: "Courses", icon: BookOpen, page: <CourseEditor /> },
    { path: "schedule", label: "Class schedule", icon: Calendar, page: <Schedule /> },
    { path: "people", label: "People & access", icon: ShieldCheck, page: <People /> },
    { path: "graduation", label: "Progress & graduation", icon: GraduationCap, page: <Graduation /> },
  ],
}
const roleNames: Record<Role, string> = { student: "Student", teacher: "Teacher", admin: "Administrator" }

function Shell() {
  const me = useProfile()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const items = menus[me.role]
  const here = items.find((i) => i.path && pathname.startsWith(`/portal/${i.path}`))

  useEffect(() => {
    setOpen(false)
    if (me.role !== "admin") return
    void supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("status", "new").then(({ count }) => setUnread(count ?? 0))
  }, [pathname, me.role])

  const link = (path: string, label: string, Icon: LucideIcon, end = false) => (
    <NavLink key={path} to={`/portal${path && `/${path}`}`} end={end} className={({ isActive }) => `flex items-center gap-4 rounded-[5px] px-3.5 py-3 text-[13px] ${isActive ? "bg-[#29466f] font-semibold text-white [&_svg]:text-gold" : "text-[#c4d1e7] hover:bg-navy-soft"}`}>
      <Icon size={19} aria-hidden="true" />{label}{path === "messages" && unread > 0 && <span className="ml-auto rounded bg-gold px-1.5 text-[11px] font-semibold text-navy">{unread}</span>}
    </NavLink>
  )
  return (
    <div className="min-h-screen bg-mist lg:pl-[248px]">
      <aside id="portal-menu" className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col overflow-y-auto bg-navy px-4 py-7 print:hidden ${open ? "" : "max-lg:hidden"}`}>
        <Link to="/portal" className="mx-2 rounded-[5px] bg-white p-2"><img src={Logo} alt="Portal home" width={212} height={32} className="h-auto w-full" /></Link>
        <p className="mt-5 mb-9 px-3 text-[10px] font-semibold text-gold">INSTITUTE PORTAL</p>
        <p className="mb-3 px-3 text-[9px] font-semibold text-[#9cb2d5]">WORKSPACE</p>
        <nav aria-label="Portal" className="flex flex-1 flex-col gap-2.5">
          {items.map((i) => link(i.path, i.label, i.icon, !i.path))}
          <div className="mt-auto border-t border-navy-line pt-4">
            {me.role !== "admin" && link("support", "Help & support", CircleHelp)}
            {link("account", "Account & security", ShieldCheck)}
            <Link to="/" className="mt-3 block px-3.5 text-[11px] text-[#9cb2d5] hover:text-white">Back to ministry website ↗</Link>
          </div>
        </nav>
      </aside>
      {open && <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-navy/60 lg:hidden" />}
      <header className="flex min-h-[88px] items-center gap-4 bg-white px-5 py-4 sm:px-10 print:hidden">
        <button type="button" className="p-1 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="portal-menu" aria-label="Open menu">{open ? <X /> : <Menu />}</button>
        <p className="hidden text-xs text-muted sm:block">{roleNames[me.role]} / {here?.label ?? items[0].label}</p>
        <div className="ml-auto flex items-center gap-6">
          {me.role !== "teacher" && <Link to="/portal/messages" aria-label={unread ? `${unread} new messages` : "Messages"} className="relative"><Bell size={19} />{unread > 0 && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-gold" />}</Link>}
          <div className="border-l border-line pl-6"><p className="text-[13px] font-semibold">{me.full_name}</p><p className="mt-1 text-[11px] text-muted">{roleNames[me.role]} · <button type="button" onClick={() => void supabase.auth.signOut({ scope: "local" })} className="hover:underline">Sign out</button></p></div>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-5 py-9 sm:px-10">
        <Routes>
          {items.flatMap((i) => [
            i.path ? <Route key={i.path} path={i.path} element={i.page} /> : <Route key="home" index element={i.page} />,
            ...(i.child ? [<Route key={i.child[0]} path={i.child[0]} element={i.child[1]} />] : []),
          ])}
          <Route path="support" element={<Support />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function Portal() {
  return <AuthProvider><Gate><Shell /></Gate></AuthProvider>
}
