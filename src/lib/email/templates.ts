/**
 * Transactional email templates for REAL DESIGNS.
 *
 * Pure module: no server imports, no network, no environment access, so the
 * templates can be rendered and tested anywhere. Every dynamic field is
 * HTML-escaped before it reaches the markup. Styling is inline and uses no
 * external images so the emails render the same in every client.
 */

export type EmailContent = { subject: string; html: string; text: string };

const DEFAULT_APP_URL = "https://realdesigns.ai";
const BRAND = "REAL DESIGNS";
const RED = "#CC0000";
const INK = "#111111";
const MUTED = "#6B6B6B";
const LINE = "#E6E6E6";
const FONT = "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO = "'DM Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/** Escapes text for safe use in HTML content and double-quoted attributes. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only http(s) links are allowed into an href; anything else falls back. */
function safeUrl(url: string | undefined, fallback: string): string {
  const candidate = (url ?? "").trim();
  return /^https?:\/\//i.test(candidate) ? candidate : fallback;
}

function baseUrl(appUrl: string | undefined): string {
  return safeUrl(appUrl, DEFAULT_APP_URL).replace(/\/+$/, "");
}

function greeting(name: string | undefined): string {
  const clean = (name ?? "").trim();
  return clean ? `Hi ${clean},` : "Hi there,";
}

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;"><tr><td style="border-radius:999px;background:${RED};"><a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(label)}</a></td></tr></table>`;
}

function paragraph(html: string): string {
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.6;color:${INK};">${html}</p>`;
}

function small(html: string): string {
  return `<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${MUTED};">${html}</p>`;
}

function layout(input: { title: string; preheader: string; body: string; footer?: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#F5F5F5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(input.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F5F5F5;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#FFFFFF;border:1px solid ${LINE};border-radius:16px;">
<tr><td style="padding:28px 28px 0;">
<span style="display:inline-block;padding:6px 12px;border-radius:6px;background:${INK};font-family:${FONT};font-size:13px;font-weight:700;letter-spacing:0.08em;color:#FFFFFF;">REAL <span style="color:${RED};">DESIGNS</span></span>
</td></tr>
<tr><td style="padding:24px 28px 28px;">
<h1 style="margin:0 0 16px;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:700;color:${INK};">${escapeHtml(input.title)}</h1>
${input.body}
</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid ${LINE};">
<p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED};">${input.footer ?? `You are receiving this email because you have a ${BRAND} account.`}</p>
<p style="margin:6px 0 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${MUTED};">${BRAND} · <a href="${DEFAULT_APP_URL}" style="color:${MUTED};">realdesigns.ai</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function welcomeEmailTemplate(input: { name?: string | undefined; appUrl?: string | undefined } = {}): EmailContent {
  const studioUrl = `${baseUrl(input.appUrl)}/app`;
  const hello = greeting(input.name);
  const html = layout({
    title: `Welcome To ${BRAND}`,
    preheader: "Your account is ready. You get 5 free designs every day.",
    body: [
      paragraph(escapeHtml(hello)),
      paragraph(
        `Your account is ready. Upload a room photo, pick a design style, and see it redesigned in moments.`,
      ),
      paragraph(
        `You get <strong>5 free designs every day</strong>, so you can try new looks on every listing without spending a credit.`,
      ),
      button("Open The Studio", studioUrl),
      small(`Or paste this link into your browser: <a href="${escapeHtml(studioUrl)}" style="color:${RED};">${escapeHtml(studioUrl)}</a>`),
    ].join("\n"),
  });
  const text = [
    hello,
    "",
    `Welcome to ${BRAND}. Your account is ready.`,
    "Upload a room photo, pick a design style, and see it redesigned in moments.",
    "",
    "You get 5 free designs every day, so you can try new looks on every listing without spending a credit.",
    "",
    `Open the Studio: ${studioUrl}`,
    "",
    `- ${BRAND}`,
  ].join("\n");
  return { subject: `Welcome To ${BRAND}`, html, text };
}

export function receiptEmailTemplate(input: {
  name?: string | undefined;
  planName: string;
  amountFormatted: string;
  creditsAdded?: number | undefined;
  receiptDate: string;
  receiptId: string;
  appUrl?: string | undefined;
}): EmailContent {
  const accountUrl = `${baseUrl(input.appUrl)}/app`;
  const hello = greeting(input.name);
  const rows: Array<[string, string, boolean]> = [
    ["Plan", input.planName, false],
    ["Amount Paid", input.amountFormatted, true],
    ...(typeof input.creditsAdded === "number"
      ? ([["Credits Added", String(input.creditsAdded), true]] as Array<[string, string, boolean]>)
      : []),
    ["Date", input.receiptDate, false],
    ["Receipt Number", input.receiptId, true],
  ];
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 8px;border:1px solid ${LINE};border-radius:12px;">${rows
    .map(
      ([label, value, mono], i) =>
        `<tr><td style="padding:12px 16px;font-family:${FONT};font-size:14px;color:${MUTED};${i ? `border-top:1px solid ${LINE};` : ""}">${escapeHtml(label)}</td><td align="right" style="padding:12px 16px;font-family:${mono ? MONO : FONT};font-size:14px;font-weight:600;color:${INK};${i ? `border-top:1px solid ${LINE};` : ""}">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>`;
  const html = layout({
    title: "Your Receipt",
    preheader: `${input.planName}, ${input.amountFormatted}`,
    body: [
      paragraph(escapeHtml(hello)),
      paragraph("Thanks for your payment. Here is your receipt for your records."),
      table,
      button("View Your Account", accountUrl),
      small("Questions about this charge? Reply to this email and we will help."),
    ].join("\n"),
  });
  const text = [
    hello,
    "",
    "Thanks for your payment. Here is your receipt for your records.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    `View your account: ${accountUrl}`,
    "Questions about this charge? Reply to this email and we will help.",
    "",
    `- ${BRAND}`,
  ].join("\n");
  return { subject: `Your ${BRAND} Receipt: ${input.planName}`, html, text };
}

export function passwordResetEmailTemplate(input: { name?: string | undefined; resetUrl: string }): EmailContent {
  const resetUrl = safeUrl(input.resetUrl, DEFAULT_APP_URL);
  const hello = greeting(input.name);
  const html = layout({
    title: "Reset Your Password",
    preheader: `Use this link to choose a new ${BRAND} password.`,
    body: [
      paragraph(escapeHtml(hello)),
      paragraph(`We received a request to reset the password for your ${BRAND} account. Choose a new one with the button below.`),
      button("Reset Password", resetUrl),
      small(`If the button does not work, paste this link into your browser:<br><a href="${escapeHtml(resetUrl)}" style="color:${RED};word-break:break-all;">${escapeHtml(resetUrl)}</a>`),
      small("If you did not ask for this, you can ignore this email and your password will stay the same. Never share this link with anyone."),
    ].join("\n"),
    footer: `You are receiving this email because a password reset was requested for your ${BRAND} account.`,
  });
  const text = [
    hello,
    "",
    `We received a request to reset the password for your ${BRAND} account.`,
    "",
    `Reset your password: ${resetUrl}`,
    "",
    "If you did not ask for this, you can ignore this email and your password will stay the same. Never share this link with anyone.",
    "",
    `- ${BRAND}`,
  ].join("\n");
  return { subject: `Reset Your ${BRAND} Password`, html, text };
}

export function oneDayReengagementEmailTemplate(
  input: { name?: string | undefined; appUrl?: string | undefined; preferencesUrl?: string | undefined } = {},
): EmailContent {
  const root = baseUrl(input.appUrl);
  const studioUrl = `${root}/app`;
  const preferencesUrl = safeUrl(input.preferencesUrl, `${root}/app`);
  const hello = greeting(input.name);
  const html = layout({
    title: "Your Free Designs Are Ready Again",
    preheader: "Redesign a room or share a presentation with a client today.",
    body: [
      paragraph(escapeHtml(hello)),
      paragraph("Your 5 free daily designs have refilled. Here are two quick things to try today:"),
      paragraph("<strong>Redesign A Room</strong> - upload a photo and try a fresh design style in moments."),
      paragraph("<strong>Share A Presentation</strong> - send a client a link to the designs you like best."),
      button("Back To The Studio", studioUrl),
    ].join("\n"),
    footer: `Don't want these reminders? <a href="${escapeHtml(preferencesUrl)}" style="color:${MUTED};">Update your email preferences</a> at any time.`,
  });
  const text = [
    hello,
    "",
    "Your 5 free daily designs have refilled. Here are two quick things to try today:",
    "",
    "- Redesign a room: upload a photo and try a fresh design style in moments.",
    "- Share a presentation: send a client a link to the designs you like best.",
    "",
    `Back to the Studio: ${studioUrl}`,
    "",
    `Don't want these reminders? Update your email preferences: ${preferencesUrl}`,
    "",
    `- ${BRAND}`,
  ].join("\n");
  return { subject: "Your Free Designs Are Ready Again", html, text };
}

function heading(text: string): string {
  return `<h2 style="margin:24px 0 8px;font-family:${FONT};font-size:17px;line-height:1.35;font-weight:700;color:${INK};">${escapeHtml(text)}</h2>`;
}

function textLink(label: string, href: string): string {
  return `<a href="${escapeHtml(href)}" style="color:${RED};font-weight:600;">${escapeHtml(label)}</a>`;
}

/** Footer for the opt-in welcome series; always carries a working unsubscribe link. */
function seriesFooter(unsubscribeUrl: string): string {
  return `You are receiving this email because you asked for product tips when you joined ${BRAND}. <a href="${escapeHtml(unsubscribeUrl)}" style="color:${MUTED};">Unsubscribe</a> at any time.`;
}

type SeriesInput = {
  name?: string | undefined;
  appUrl?: string | undefined;
  unsubscribeUrl: string;
};

/** Welcome series email 2: a shoppable room link and a before/after showcase for clients. */
export function welcomeShopRoomEmailTemplate(input: SeriesInput): EmailContent {
  const root = baseUrl(input.appUrl);
  const studioUrl = `${root}/app`;
  const unsubscribeUrl = safeUrl(input.unsubscribeUrl, root);
  const hello = greeting(input.name);
  const subject = "Send Clients A Room They Can Shop";
  const html = layout({
    title: subject,
    preheader: "Turn a finished design into a clickable link and a before and after showcase.",
    body: [
      paragraph(escapeHtml(hello)),
      paragraph(
        "A finished design does more when a client can click on it. Here are two ways to share your work in a few minutes.",
      ),
      heading("Create A Shop This Room Link"),
      paragraph(
        "Open a finished design in the Studio and choose <strong>Shop The Design</strong>. The furniture and decor in the room are matched to products, each with its own pin. Then choose <strong>Copy Shoppable Room Link</strong> and paste the link into a text, an email or a listing.",
      ),
      heading("Build A Before And After Showcase"),
      paragraph(
        "Add your favorite designs to a <strong>Presentation</strong> to put the original photo and the new look side by side, in the order you choose. Share the presentation link and your client can view it on any device.",
      ),
      button("Open The Studio", studioUrl),
      small(
        `Or paste this link into your browser: <a href="${escapeHtml(studioUrl)}" style="color:${RED};">${escapeHtml(studioUrl)}</a>`,
      ),
    ].join("\n"),
    footer: seriesFooter(unsubscribeUrl),
  });
  const text = [
    hello,
    "",
    "A finished design does more when a client can click on it. Here are two ways to share your work in a few minutes.",
    "",
    "Create A Shop This Room Link",
    "Open a finished design in the Studio and choose Shop The Design. The furniture and decor in the room are matched to products, each with its own pin. Then choose Copy Shoppable Room Link and paste the link into a text, an email or a listing.",
    "",
    "Build A Before And After Showcase",
    "Add your favorite designs to a Presentation to put the original photo and the new look side by side, in the order you choose. Share the presentation link and your client can view it on any device.",
    "",
    `Open the Studio: ${studioUrl}`,
    "",
    `- ${BRAND}`,
    "",
    `Unsubscribe from these tips: ${unsubscribeUrl}`,
  ].join("\n");
  return { subject, html, text };
}

/** Welcome series email 3: one room photo to a marketing video, plus Founding Member pricing and credit packs. */
export function welcomeVideoOfferEmailTemplate(input: SeriesInput): EmailContent {
  const root = baseUrl(input.appUrl);
  const studioUrl = `${root}/app`;
  const foundersUrl = `${root}/founders`;
  const pricingUrl = `${root}/pricing`;
  const unsubscribeUrl = safeUrl(input.unsubscribeUrl, root);
  const hello = greeting(input.name);
  const subject = "Turn One Room Photo Into A 4K Marketing Video";
  const html = layout({
    title: subject,
    preheader: "Animate a design into a video, and see Founding Member pricing and credit packs.",
    body: [
      paragraph(escapeHtml(hello)),
      paragraph(
        "A single room photo can become a short video for a listing, a social post or a client update. Here is how.",
      ),
      heading("Make The Video"),
      paragraph(
        "Upload a room photo in the Studio and create the design you want to show. Choose <strong>Animate</strong> to turn the image into a short cinematic clip, then download it or add it to a listing video.",
      ),
      button("Open The Studio", studioUrl),
      heading("Founding Member Pricing"),
      paragraph(
        `The first 500 accounts lock launch pricing for as long as the subscription stays active. ${textLink("See Founding Member Pricing", foundersUrl)}`,
      ),
      heading("One-Time Credit Packs"),
      paragraph(
        `Need more designs or videos without a subscription? Credit packs are a one-time purchase and the credits never expire. ${textLink("See Plans And Credit Packs", pricingUrl)}`,
      ),
    ].join("\n"),
    footer: seriesFooter(unsubscribeUrl),
  });
  const text = [
    hello,
    "",
    "A single room photo can become a short video for a listing, a social post or a client update. Here is how.",
    "",
    "Make The Video",
    "Upload a room photo in the Studio and create the design you want to show. Choose Animate to turn the image into a short cinematic clip, then download it or add it to a listing video.",
    `Open the Studio: ${studioUrl}`,
    "",
    "Founding Member Pricing",
    `The first 500 accounts lock launch pricing for as long as the subscription stays active. See Founding Member Pricing: ${foundersUrl}`,
    "",
    "One-Time Credit Packs",
    `Need more designs or videos without a subscription? Credit packs are a one-time purchase and the credits never expire. See Plans And Credit Packs: ${pricingUrl}`,
    "",
    `- ${BRAND}`,
    "",
    `Unsubscribe from these tips: ${unsubscribeUrl}`,
  ].join("\n");
  return { subject, html, text };
}
