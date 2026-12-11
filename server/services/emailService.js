const createTransporter = require('../config/nodemailer');

const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

const BRAND = 'Rrugo';
const isProd = process.env.NODE_ENV === 'production';

/** Web origins of the site (from CLIENT_URL). The first one is the default for links in emails. */
const webOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter((s) => /^https?:\/\//.test(s));

/**
 * Base URL for links in an email. Uses the site the request came from when it is one of ours,
 * so a reset asked from localhost opens on localhost and one from the live site opens there.
 */
const clientUrl = (requestOrigin) => {
  const origins = webOrigins();
  const origin = String(requestOrigin || '').replace(/\/+$/, '');
  if (origin && origins.includes(origin)) return origin;
  return origins[0] || 'http://localhost:5173';
};

const isEmailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

/** Shared branded layout for every email. */
const layout = ({ title, intro, body = '', button, footnote = '' }) => `
<!DOCTYPE html>
<html lang="sq"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#F5F7FA;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
        <tr><td style="background:#0F172A;padding:22px 28px;">
          <span style="display:inline-block;width:30px;height:30px;border-radius:9px;background:#2563EB;vertical-align:middle;"></span>
          <span style="color:#ffffff;font-size:20px;font-weight:800;vertical-align:middle;margin-left:8px;">Rrug<span style="color:#60A5FA;">o</span></span>
        </td></tr>
        <tr><td style="padding:32px 28px 8px;">
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">${escapeHtml(title)}</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">${intro}</p>
          ${body}
          ${button ? `
          <p style="margin:24px 0;">
            <a href="${button.url}" style="display:inline-block;padding:13px 26px;background:#2563EB;color:#ffffff;text-decoration:none;border-radius:12px;font-weight:700;font-size:15px;">${escapeHtml(button.label)}</a>
          </p>
          <p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:#64748B;">Nëse butoni nuk punon, kopjoni këtë link në shfletues:<br><a href="${button.url}" style="color:#2563EB;word-break:break-all;">${button.url}</a></p>` : ''}
          ${footnote ? `<p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#64748B;">${footnote}</p>` : ''}
        </td></tr>
        <tr><td style="padding:18px 28px 26px;border-top:1px solid #F1F5F9;font-size:12px;color:#94A3B8;">
          ${BRAND} — Makina me qira kudo në Kosovë
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const sendEmail = async (to, subject, html, { devLink } = {}) => {
  if (!isEmailConfigured()) {
    // Without SMTP settings nothing can be sent; in development print the link so the flow can still be tested.
    if (!isProd) console.log(`[email] SMTP not configured, not sent to ${to}: "${subject}"${devLink ? `\n[email] Link: ${devLink}` : ''}`);
    return false;
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      // Gmail and most providers only allow sending as the signed-in account.
      from: `"${BRAND}" <${process.env.SMTP_USER}>`,
      replyTo: process.env.FROM_EMAIL || process.env.SMTP_USER,
      to,
      subject,
      html,
    });
    if (!isProd) console.log(`[email] Sent "${subject}" to ${to}`);
    return true;
  } catch (error) {
    console.error('[email] Send error:', error.message);
    if (!isProd && devLink) console.log(`[email] Link: ${devLink}`);
    return false;
  }
};

/** Checks the SMTP login without sending anything. */
const verifyEmailConnection = async () => {
  if (!isEmailConfigured()) return { ok: false, reason: 'SMTP_HOST, SMTP_USER ose SMTP_PASS mungon' };
  try {
    await createTransporter().verify();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
};

const sendVerificationEmail = async (email, token, name, origin) => {
  const url = `${clientUrl(origin)}/verify-email/${token}`;
  const html = layout({
    title: 'Konfirmo email-in',
    intro: `Përshëndetje ${escapeHtml(name)}, faleminderit që u regjistruat në ${BRAND}! Konfirmoni adresën e email-it duke shtypur butonin më poshtë.`,
    button: { url, label: 'Konfirmo email-in' },
    footnote: 'Linku skadon pas 24 orësh.',
  });
  return sendEmail(email, `${BRAND} – Konfirmo email-in`, html, { devLink: url });
};

const sendPasswordResetEmail = async (email, token, name, origin) => {
  const url = `${clientUrl(origin)}/reset-password/${token}`;
  const html = layout({
    title: 'Rivendos fjalëkalimin',
    intro: `Përshëndetje ${escapeHtml(name)}, morëm një kërkesë për të ndryshuar fjalëkalimin e llogarisë suaj në ${BRAND}. Shtypni butonin për të vendosur një fjalëkalim të ri.`,
    button: { url, label: 'Vendos fjalëkalim të ri' },
    footnote: 'Linku skadon pas 1 ore dhe mund të përdoret vetëm një herë. Nëse nuk e keni kërkuar ju, injoroni këtë email — fjalëkalimi juaj mbetet i njëjtë.',
  });
  return sendEmail(email, `${BRAND} – Rivendos fjalëkalimin`, html, { devLink: url });
};

const sendBookingConfirmation = async (email, bookingData, name) => {
  const fmt = (d) => new Date(d).toLocaleDateString('sq-AL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const row = (k, v) => `<tr><td style="padding:8px 0;color:#64748B;font-size:14px;">${k}</td><td style="padding:8px 0;text-align:right;font-weight:600;font-size:14px;">${v}</td></tr>`;
  const html = layout({
    title: 'Rezervimi u konfirmua!',
    intro: `Përshëndetje ${escapeHtml(name)}, pronari e pranoi kërkesën tuaj. Ja detajet:`,
    body: `<table role="presentation" width="100%" style="border-top:1px solid #F1F5F9;border-bottom:1px solid #F1F5F9;margin:8px 0 16px;">
      ${row('Makina', escapeHtml(bookingData.vehicleTitle))}
      ${row('Marrja', fmt(bookingData.startDate))}
      ${row('Kthimi', fmt(bookingData.endDate))}
      ${row('Totali', `€${escapeHtml(bookingData.totalPrice)}`)}
    </table>`,
    button: { url: `${clientUrl()}/dashboard`, label: 'Shiko rezervimin' },
    footnote: `Faleminderit që zgjodhët ${BRAND}!`,
  });
  return sendEmail(email, `${BRAND} – Rezervimi u konfirmua`, html);
};

const sendNotification = async (email, subject, messageHtml) => {
  const html = layout({
    title: subject,
    intro: '',
    body: `<div style="font-size:15px;line-height:1.6;color:#334155;">${messageHtml}</div>`,
    button: { url: `${clientUrl()}/owner-dashboard`, label: 'Hap panelin' },
  });
  return sendEmail(email, `${BRAND} – ${subject}`, html);
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendBookingConfirmation,
  sendNotification,
  verifyEmailConnection,
  isEmailConfigured,
  escapeHtml,
};
