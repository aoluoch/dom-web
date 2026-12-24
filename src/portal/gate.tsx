import { useEffect, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Link } from "react-router-dom"
import Logo from "../assets/logo@2x2.png"
import { Btn, Eyebrow, Input, Notice } from "../components/ui"
import { isConfigured, resetLinkFailed, resetToken, setRemember, supabase } from "../lib/supabase"
import { useAuth } from "./auth"
import { formValues, useAction } from "./shared"

const Frame = ({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: ReactNode; children: ReactNode }) => (
  <div className="grid min-h-screen lg:grid-cols-[1.57fr_1fr]">
    <main className="flex flex-col px-5 py-10 sm:px-16">
      <Link to="/"><img src={Logo} alt="David Owusu Ministries, home" width={212} height={32} className="h-auto w-[212px] sm:w-[236px]" /></Link>
      <Link to="/" className="mt-9 text-[13px] font-medium text-royal hover:underline">← Back to website</Link>
      <div className="mx-auto w-full max-w-[512px] py-14">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 font-display text-[40px] leading-tight sm:text-[48px]">{title}</h1>
        <div className="mt-3 mb-9 text-muted">{text}</div>
        {children}
        <p className="mt-14 text-xs text-muted">Need help? <Link to="/contact" className="underline underline-offset-2">Contact the institute</Link></p>
        <p className="mt-6 text-xs text-muted"><Link to="/privacy" className="hover:underline">Privacy notice</Link></p>
      </div>
    </main>
    <aside className="hidden bg-navy px-16 py-40 text-white lg:block">
      <span className="mb-9 block h-[3px] w-12 bg-gold" aria-hidden="true" />
      <p className="font-display text-[40px] leading-[1.5]">One community.<br />A world of purpose.</p>
      <p className="mt-8 mb-16 max-w-xs text-[17px] leading-relaxed text-sky-soft">A dedicated space to learn, teach and grow together in faith.</p>
      {[["Students", "Your courses, notes and class recordings."], ["Teachers", "Your classes, resources and learners."], ["Administrators", "Admissions, courses and access management."]].map(([t, d]) => (
        <div key={t} className="border-t border-navy-line py-5"><p className="font-semibold">{t}</p><p className="mt-2 text-[13px] text-sky-soft">{d}</p></div>
      ))}
      <div className="mt-10 rounded-md bg-navy-soft p-5 text-[13px] leading-relaxed"><p className="mb-2 text-[10px] font-semibold text-gold">THE RIGHT ACCESS. FOR THE RIGHT PEOPLE.</p>Your access is assigned by the institute. Staff accounts use two-step verification.</div>
    </aside>
  </div>
)
const signOut = () => void supabase.auth.signOut({ scope: "local" })
const TextButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="text-xs font-semibold text-royal hover:underline">{children}</button>
)

function SignIn() {
  const [forgot, setForgot] = useState(resetLinkFailed)
  const [token, setToken] = useState(resetToken)
  const [show, setShow] = useState(false)
  const { busy, run, status } = useAction()

  const signIn = (e: FormEvent<HTMLFormElement>) => {
    const { email, password, remember } = formValues(e)
    void run(async () => {
      if (!isConfigured) throw new Error("The portal is not connected yet. Please contact the institute.")
      setRemember(remember === "on")
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.status === 429 ? "Too many attempts. Please wait a few minutes and try again."
        : error.status && error.status < 500 ? "That email and password do not match an active account." : "We could not sign you in. Check your connection and try again.")
    })
  }
  const sendReset = (e: FormEvent<HTMLFormElement>) => {
    const { email } = formValues(e)
    void run(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/portal` })
      if (error?.status === 429) throw new Error("Please wait a few minutes before asking for another link.")
      if (error) throw new Error("We could not send the link right now. Please contact admissions.")
      // Same answer whether or not the account exists.
      return "If that email has a portal account, a reset link is on its way."
    })
  }

  const openReset = () => run(async () => {
    const { error } = await supabase.auth.verifyOtp({ token_hash: token!, type: "recovery" })
    history.replaceState(null, "", location.pathname)
    if (error) { setToken(null); setForgot(true); throw new Error("That reset link has expired or was already used. Request a new one below.") }
  })

  if (token) return (
    <Frame eyebrow="Account recovery" title="Almost there." text="Continue to choose a new password for your portal account.">
      {status}
      <Btn tone="action" className="w-full" disabled={busy} onClick={() => void openReset()}>Choose a new password →</Btn>
    </Frame>
  )
  if (forgot) return (
    <Frame eyebrow="Account recovery" title="Find your way back." text="Enter your portal email and we’ll send a secure link to choose a new password.">
      {resetLinkFailed && !status && <div className="mb-6"><Notice bad>That reset link has expired or was already used. Request a new one below.</Notice></div>}
      <form key="forgot" onSubmit={sendReset} className="space-y-6">
        <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        {status}
        <Btn type="submit" tone="action" className="w-full" disabled={busy}>Send reset link →</Btn>
        <TextButton onClick={() => setForgot(false)}>← Back to sign in</TextButton>
      </form>
    </Frame>
  )
  return (
    <Frame eyebrow="Your DOM Institute portal" title="Welcome back." text="Sign in to continue your learning journey.">
      <form key="sign-in" onSubmit={signIn} className="space-y-6">
        <Input label="Email address" name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
        <div className="relative">
          <Input label="Password" name="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-4 bottom-3 bg-white pl-2 text-xs font-semibold text-royal">{show ? "Hide" : "Show"}</button>
        </div>
        <div className="flex items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-xs text-muted"><input type="checkbox" name="remember" className="h-4 w-4" />Keep me signed in</label>
          <TextButton onClick={() => setForgot(true)}>Forgot password?</TextButton>
        </div>
        {status}
        <Btn type="submit" tone="action" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in securely →"}</Btn>
      </form>
      <p className="mt-9 text-[13px] leading-loose text-muted">Accepted student?<br /><strong className="font-semibold">Use the credentials issued by admissions.</strong></p>
    </Frame>
  )
}

const CodeInput = () => <Input label="Verification code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" title="Six digits" required autoFocus />

async function verifyCode(factorId: string, code: string) {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code })
  if (error) throw new Error(error.status === 429 ? "Too many attempts. Please wait a few minutes." : "That code is not right. Wait for a new one and try again.")
}

function Verify() {
  const { busy, run, status } = useAction()
  const { refresh } = useAuth()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    const { code } = formValues(e)
    void run(async () => {
      const { data, error } = await supabase.auth.mfa.listFactors()
      const factor = data?.totp[0]
      if (error || !factor) throw new Error("We could not reach your authenticator setup. Please try again.")
      await verifyCode(factor.id, code)
      await refresh()
    })
  }
  return (
    <Frame eyebrow="Account security / Step 2 of 2" title="A little extra security." text="Enter the six-digit code from your authenticator app.">
      <form onSubmit={submit} className="space-y-6">
        <CodeInput />
        {status}
        <Btn type="submit" tone="action" className="w-full" disabled={busy}>Verify &amp; continue →</Btn>
        <p className="text-xs leading-relaxed text-muted">Can’t access your authenticator? Another administrator can reset your two-step verification.</p>
        <TextButton onClick={signOut}>← Use a different account</TextButton>
      </form>
    </Frame>
  )
}

/** Shows the QR code, then confirms the first code. Also used from Account & security. */
export function AuthenticatorSetup({ onDone }: { onDone: () => Promise<void> | void }) {
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string }>()
  const { busy, run, status } = useAction()
  const start = () => run(async () => {
    const { data: existing } = await supabase.auth.mfa.listFactors()
    for (const f of existing?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id })
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "DOM Institute" })
    if (error) throw new Error("We could not start the setup. Please try again.")
    setFactor({ id: data.id, qr: `data:image/svg+xml,${encodeURIComponent(data.totp.qr_code.replace(/^data:image\/svg\+xml;utf-8,/, ""))}`, secret: data.totp.secret })
  })
  const submit = (e: FormEvent<HTMLFormElement>) => {
    const { code } = formValues(e)
    void run(async () => { await verifyCode(factor!.id, code); await onDone() })
  }
  if (!factor) return <div className="space-y-5">{status}<Btn tone="action" disabled={busy} onClick={start}>Set up authenticator →</Btn></div>
  return (
    <form onSubmit={submit} className="space-y-6">
      <ol className="list-decimal space-y-2 pl-5 text-sm text-muted"><li>Open an authenticator app such as Google Authenticator, 1Password or Authy.</li><li>Scan this code, or type the key by hand.</li><li>Enter the six digits it shows.</li></ol>
      <div className="flex flex-wrap items-center gap-6">
        <img src={factor.qr} alt="QR code for your authenticator app" width={180} height={180} className="rounded-md border border-line bg-white p-2" />
        <p className="min-w-0 flex-1 text-xs text-muted">Setup key<br /><span className="mt-1 inline-block font-mono text-sm break-all text-navy select-all">{factor.secret}</span></p>
      </div>
      <CodeInput />
      {status}
      <Btn type="submit" tone="action" disabled={busy} className="w-full">Verify &amp; continue →</Btn>
    </form>
  )
}

export function PasswordForm({ onDone }: { onDone: () => Promise<void> | void }) {
  const { busy, run, status } = useAction()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    const { password, confirm } = formValues(e)
    const form = e.currentTarget
    void run(async () => {
      if (password !== confirm) throw new Error("The two passwords do not match.")
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw new Error(error.message)
      form.reset()
      await onDone()
      return "Your new password is saved."
    })
  }
  return (
    <form onSubmit={submit} className="space-y-6">
      <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required placeholder="Enter a new password" hint="Use 12+ characters. Choose a unique password you haven’t used elsewhere." />
      <Input label="Confirm new password" name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={72} required placeholder="Re-enter your new password" />
      {status}
      <Btn type="submit" tone="action" className="w-full" disabled={busy}>Save password →</Btn>
    </form>
  )
}

/** Shows whichever step stands between this person and the portal. */
export default function Gate({ children }: { children: ReactNode }) {
  const { stage, session, refresh, passwordSaved } = useAuth()
  useEffect(() => { document.title = "Institute portal | David Owusu Ministries" }, [])
  switch (stage) {
    case "ready": return children
    case "loading": return <div className="flex min-h-screen items-center justify-center bg-mist"><Notice>Opening your portal…</Notice></div>
    case "signed-out": return <SignIn />
    case "verify": return <Verify />
    case "new-password": return (
      <Frame eyebrow="Secure your account" title="A password of your own." text={<><strong className="font-semibold text-navy">{session?.user.email}</strong> · Identity confirmed</>}>
        <PasswordForm onDone={passwordSaved} />
      </Frame>
    )
    case "enrol": return (
      <Frame eyebrow="Staff security" title="Protect your workspace." text="Staff accounts can see student records, so they need a second step at sign-in.">
        <AuthenticatorSetup onDone={refresh} />
        <div className="mt-6"><TextButton onClick={signOut}>← Use a different account</TextButton></div>
      </Frame>
    )
    case "error": return (
      <Frame eyebrow="Your DOM Institute portal" title="We couldn’t open your portal." text="Check your connection, then try again."><Btn tone="action" onClick={() => void refresh()}>Try again</Btn></Frame>
    )
    default: return (
      <Frame eyebrow="Your DOM Institute portal" title={stage === "expired" ? "Your temporary password expired." : "This account has no access."}
        text={stage === "expired" ? "Temporary passwords last 24 hours. Ask admissions to issue a new one." : "Portal access is assigned by the institute. Contact admissions if you think this is a mistake."}>
        <Btn onClick={signOut}>Sign out</Btn>
      </Frame>
    )
  }
}
