import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import dbConnection from "@/lib/db";
import OtpCode from "@/models/OtpCode";
import { getMailer, otpEmail } from "@/lib/mailer";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_COOLDOWN_MS = 30 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function isValidEmail(email) {
  return EMAIL_RE.test(email) && email.length <= 254;
}

export function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

export async function issueOtp({ email, purpose, name = "", payload = {} }) {
  await dbConnection();
  const existing = await OtpCode.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (existing && Date.now() - new Date(existing.createdAt).getTime() < OTP_COOLDOWN_MS) {
    const wait = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - new Date(existing.createdAt).getTime())) / 1000);
    return { blocked: true, wait };
  }

  const code = generateOtp();
  const codeHash = await bcrypt.hash(code, 10);
  await OtpCode.deleteMany({ email, purpose });
  await OtpCode.create({
    email,
    purpose,
    codeHash,
    name,
    payload,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const { transporter, user } = getMailer();
  await transporter.sendMail({
    from: `"Al Haroon Hardware" <${user}>`,
    to: email,
    subject: purpose === "contact" ? "Verification code – send your message" : "Your login verification code",
    html: otpEmail({ name, code, purpose }),
  });

  return { blocked: false };
}

export async function consumeOtp({ email, code, purpose }) {
  await dbConnection();
  const record = await OtpCode.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (!record) return { ok: false, error: "Please request a new code." };
  if (record.expiresAt.getTime() < Date.now()) {
    await OtpCode.deleteOne({ _id: record._id });
    return { ok: false, error: "Code has expired. Please request a new one." };
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await OtpCode.deleteOne({ _id: record._id });
    return { ok: false, error: "Too many wrong attempts. Please request a new code." };
  }
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "Enter the 6-digit code." };

  const valid = await bcrypt.compare(code, record.codeHash);
  if (!valid) {
    record.attempts += 1;
    await record.save();
    const left = OTP_MAX_ATTEMPTS - record.attempts;
    return { ok: false, error: `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.` };
  }

  const { name, payload } = record;
  await OtpCode.deleteOne({ _id: record._id });
  return { ok: true, name, payload };
}
