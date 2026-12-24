const date = (options: Intl.DateTimeFormatOptions) => (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", options)

/** For date-only values such as a course start: never shifts with the viewer's time zone. */
export const fmtDay = date({ day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
export const fmtWeekday = date({ weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
export const fmtDate = date({ day: "numeric", month: "short", year: "numeric" })
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" })
export const fmtUtcTime = (iso: string) =>
  `${new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} GMT`
export const fmtSize = (bytes: number | null) =>
  bytes === null ? "" : bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`
export const two = (n: number) => String(n).padStart(2, "0")
/** <input type="datetime-local"> value in the viewer's own time zone. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
