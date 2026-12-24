import { useEffect, useState } from "react"
import { isConfigured, supabase, unwrap } from "./supabase"
import type { Cohort, Course, Topic } from "./types"

export type CatalogueCourse = Course & { course_topics: Topic[]; cohorts: Cohort[] }

let request: Promise<CatalogueCourse[]> | null = null
async function load(): Promise<CatalogueCourse[]> {
  if (!isConfigured) return []
  const rows = unwrap(await supabase.from("courses").select("*, course_topics(*), cohorts(*)").eq("status", "published")) as CatalogueCourse[]
  for (const c of rows) {
    c.course_topics.sort((a, b) => a.position - b.position)
    c.cohorts = c.cohorts.filter((x) => x.status === "published").sort((a, b) => a.starts_on.localeCompare(b.starts_on))
  }
  return rows
}

/** Courses with a public intake. Undefined while loading; empty if none, so pages fall back to registering interest. */
export function useCatalogue(): CatalogueCourse[] | undefined {
  const [courses, setCourses] = useState<CatalogueCourse[]>()
  useEffect(() => {
    let live = true
    request ??= load().catch(() => { request = null; return [] })
    request.then((c) => live && setCourses(c))
    return () => { live = false }
  }, [])
  return courses
}

/** The intake to promote: the next cohort that has not started yet. */
export function nextCohort(course: CatalogueCourse | undefined): Cohort | undefined {
  const today = new Date().toISOString().slice(0, 10)
  return course?.cohorts.find((c) => c.starts_on >= today)
}
export function intakeState(c: Cohort): "upcoming" | "open" | "closed" {
  const now = Date.now()
  if (!c.applications_open_at || !c.applications_close_at || now < Date.parse(c.applications_open_at)) return "upcoming"
  return now > Date.parse(c.applications_close_at) ? "closed" : "open"
}
export const HELP_LINES: [string, string][] = [
  ["Africa", "+254 759 212 577"], ["Europe", "+44 7512 525 522"], ["USA", "+1 (519) 282-5171"],
]
