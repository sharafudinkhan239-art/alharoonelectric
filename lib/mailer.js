import nodemailer from "nodemailer";

export function getMailer() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    throw new Error("Email is not configured. Please set EMAIL_USER and EMAIL_PASS.");
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return { transporter, user };
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function otpEmail({ name, code, purpose = "login" }) {
  const action =
    purpose === "register"
      ? "account create karne"
      : purpose === "contact"
        ? "apni enquiry bhejne"
        : "login";
  return `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">Al Haroon Hardware</h2>
      <p>Assalam-o-Alaikum ${escapeHtml(name || "Customer")},</p>
      <p>${action} ke liye verification code please:</p>
      <p style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #059669; margin: 18px 0;">${code}</p>
      <p style="color: #475569; font-size: 14px;">Ye code 10 minute tak valid hai. Kisi ke sath share na karein.</p>
    </div>
  `;
}

export function newMessageEmail({ id, name, email, phone, subject, message }) {
  const replyUrl = `${process.env.NEXT_PUBLIC_SITE_URL || ""}/dashboard/messages?open=${id}`;
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">Naya customer message</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phone || "-")}</p>
      <p><strong>Subject:</strong> ${escapeHtml(subject || "Website enquiry")}</p>
      <div style="border-left: 4px solid #059669; padding: 8px 12px; background: #f8fafc; white-space: pre-wrap;">${escapeHtml(message)}</div>
      <p style="margin-top: 18px;">
        <a href="${replyUrl}" style="background: #059669; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; display: inline-block;">Reply in dashboard</a>
      </p>
    </div>
  `;
}

export function replyEmail({ name, subject, original, body }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
      <p>Assalam-o-Alaikum ${escapeHtml(name)},</p>
      <p style="white-space: pre-wrap;">${escapeHtml(body)}</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 22px 0;" />
      <p style="color: #64748b; font-size: 13px;">Your message:</p>
      <blockquote style="color: #475569; font-size: 13px; white-space: pre-wrap; border-left: 3px solid #cbd5e1; padding-left: 10px;">${escapeHtml(original)}</blockquote>
      <p style="color: #64748b; font-size: 13px;">— Al Haroon Hardware</p>
    </div>
  `;
}
