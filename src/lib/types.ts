export type Role = "student" | "teacher" | "admin"
export interface Profile {
  id: string; email: string; full_name: string; role: Role; status: "active" | "suspended"
  must_change_password: boolean; temp_password_expires_at: string | null; created_at: string
}
export interface Course { id: string; slug: string; title: string; summary: string; status: "draft" | "published" | "archived" }
export interface Topic { id: string; course_id: string; position: number; title: string; description: string }
export interface Cohort {
  id: string; course_id: string; name: string; delivery_format: string; starts_on: string
  applications_open_at: string | null; applications_close_at: string | null; dates_confirmed: boolean
  teacher_id: string | null; teacher_name: string | null; status: "draft" | "published" | "archived"
}
export type ApplicationStatus =
  "new" | "in_review" | "info_requested" | "offered" | "accepted" | "enrolled" | "declined" | "withdrawn"
export interface Application {
  id: string; application_no: string; cohort_id: string; first_name: string; last_name: string; email: string
  phone: string; country: string; time_zone: string; church: string | null; ministry_role: string | null
  motivation: string; status: ApplicationStatus; internal_note: string
  info_request: string | null; info_response: string | null
  submitted_at: string; reviewed_at: string | null; offered_at: string | null; responded_at: string | null
}
export interface Enrollment {
  id: string; cohort_id: string; student_id: string; application_id: string | null; status: "active" | "withdrawn"
  enrolled_at: string; graduated_at: string | null; graduation_email_sent_at: string | null
}
export interface Completion { enrollment_id: string; topic_id: string; completed_at: string }
export interface ClassSession {
  id: string; cohort_id: string; topic_id: string | null; title: string; starts_at: string; ends_at: string; join_url: string | null
}
export interface Resource {
  id: string; cohort_id: string; topic_id: string | null; kind: "notes" | "recording"; title: string
  file_path: string | null; file_size: number | null; url: string | null; status: "draft" | "published"
  published_at: string | null; created_at: string
}
export interface Announcement { id: string; cohort_id: string; title: string; body: string; created_at: string }
export interface Submission {
  id: string; form_type: "contact" | "membership" | "institute_interest" | "student_support"; full_name: string; email: string
  phone: string | null; subject: string; message: string | null; data: Record<string, string>
  status: "new" | "read" | "archived"; admin_note: string; created_at: string
}
export type CohortWithCourse = Cohort & { courses: Course & { course_topics: Topic[] } }
