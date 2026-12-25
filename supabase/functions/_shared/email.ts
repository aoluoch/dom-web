// One branded layout for every email the institute sends, delivered by Resend.
/** The live site. Fixed here because a mistyped setting breaks the logo and every link in every email. */
export const SITE = "https://davidowusuministries.co.uk";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface Email {
  to: string; subject: string; eyebrow: string; heading: string; paragraphs: string[];
  /** Label and value pairs shown in a box under the paragraphs, such as sign-in details. */
  details?: [label: string, value: string][];
  button?: { label: string; path: string }; note?: string;
}

export function render(mail: Email, site = SITE) {
  const e = escapeHtml, sans = "font-family:Inter,Helvetica,Arial,sans-serif";
  const href = mail.button && site + mail.button.path;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f4f7fc;padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#ffffff;border-radius:10px;border-top:4px solid #fbbf24">
<tr><td style="padding:32px 36px 0"><img src="${e(site)}/email-logo.png" width="212" height="32" alt="David Owusu Ministries" style="display:block;border:0;${sans};font-size:16px;font-weight:700;color:#102b5b"></td></tr>
<tr><td style="padding:30px 36px 0;${sans};font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#1e40af">${e(mail.eyebrow)}</td></tr>
<tr><td style="padding:10px 36px 0;font-family:'Playfair Display',Georgia,serif;font-size:32px;line-height:1.3;color:#102b5b">${e(mail.heading)}</td></tr>
<tr><td style="padding:18px 36px 0;${sans};font-size:16px;line-height:1.6;color:#4d5a6e">${mail.paragraphs.map((p) => `<p style="margin:0 0 16px">${e(p)}</p>`).join("")}</td></tr>
${mail.details?.length ? `<tr><td style="padding:4px 36px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fc;border-radius:6px"><tr><td style="padding:18px 20px 4px">${mail.details.map(([label, value]) => `<p style="margin:0 0 14px;${sans};font-size:12px;line-height:1.5;color:#647084">${e(label)}<br><span style="font-family:Menlo,Consolas,monospace;font-size:16px;color:#102b5b;word-break:break-all">${e(value)}</span></p>`).join("")}</td></tr></table></td></tr>` : ""}
${href ? `<tr><td style="padding:10px 36px 0"><a href="${e(href)}" style="display:inline-block;background:#155dfc;border-radius:6px;padding:14px 26px;${sans};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${e(mail.button!.label)}</a></td></tr>
<tr><td style="padding:20px 36px 0;${sans};font-size:12px;line-height:1.6;color:#647084">If the button does not work, copy this address into your browser:<br><a href="${e(href)}" style="color:#1e40af;word-break:break-all">${e(href)}</a></td></tr>` : ""}
${mail.note ? `<tr><td style="padding:22px 36px 0;${sans};font-size:13px;line-height:1.6;color:#647084">${e(mail.note)}</td></tr>` : ""}
<tr><td style="padding:30px 36px 32px;${sans};font-size:12px;line-height:1.6;color:#647084"><div style="border-top:1px solid #e3e8f0;padding-top:20px">DOM Institute · David Owusu Ministries International<br>Maximizing potentials. Raising leaders.</div></td></tr>
</table></td></tr></table></body></html>`;
  const text = [mail.heading, ...mail.paragraphs, ...(mail.details?.length ? [mail.details.map(([label, value]) => `${label}: ${value}`).join("\n")] : []), ...(href ? [`${mail.button!.label}: ${href}`] : []), ...(mail.note ? [mail.note] : []), "DOM Institute, David Owusu Ministries International"].join("\n\n");
  return { html, text };
}

/** Returns false (rather than pretending) when Resend is not configured. */
export async function sendEmail(mail: Email): Promise<boolean> {
  const key = Deno.env.get("RESEND_API_KEY"), from = Deno.env.get("EMAIL_FROM");
  if (!key || !from) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, reply_to: Deno.env.get("EMAIL_REPLY_TO") || undefined, ...render(mail) }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return true;
}
