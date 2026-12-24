import { createContext, useCallback, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"
import type { Session } from "@supabase/supabase-js"
import { arrivedFromResetLink, supabase } from "../lib/supabase"
import type { Profile } from "../lib/types"

/**
 * What the signed-in person must do next. This only chooses the screen: the
 * database applies the same rules to every request, so skipping a screen gains nothing.
 */
export type Stage = "loading" | "signed-out" | "no-access" | "verify" | "expired" | "new-password" | "enrol" | "ready" | "error"
interface Auth { stage: Stage; session: Session | null; profile: Profile | null; refresh: () => Promise<void>; passwordSaved: () => Promise<void> }

const Context = createContext<Auth | null>(null)
export const useAuth = () => useContext(Context)!
export const useProfile = () => useAuth().profile!

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [stage, setStage] = useState<Stage>("loading")
  const [resetting, setResetting] = useState(arrivedFromResetLink)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setResetting(true)
      if (event === "SIGNED_OUT") setResetting(false)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const token = session?.access_token
  const userId = session?.user.id
  const decide = useCallback((reset: boolean) => (async () => {
    if (!token || !userId) { setProfile(null); setStage("signed-out"); return }
    const [{ data: p, error }, { data: aal, error: aalError }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ])
    if (error || aalError) { setStage("error"); return }
    setProfile(p)
    const verified = aal.currentLevel === "aal2"
    if (!p || p.status !== "active") setStage("no-access")
    else if (aal.nextLevel === "aal2" && !verified) setStage("verify")
    else if (p.must_change_password && p.temp_password_expires_at && Date.parse(p.temp_password_expires_at) < Date.now()) setStage("expired")
    else if (p.must_change_password || reset) setStage("new-password")
    else if (p.role !== "student" && !verified) setStage("enrol")
    else setStage("ready")
  })().catch(() => setStage("error")), [token, userId])

  useEffect(() => { if (session !== undefined) void decide(resetting) }, [session, decide, resetting])

  const refresh = useCallback(() => decide(resetting), [decide, resetting])
  const passwordSaved = useCallback(async () => { setResetting(false); await decide(false) }, [decide])
  return <Context.Provider value={{ stage, session: session ?? null, profile, refresh, passwordSaved }}>{children}</Context.Provider>
}
