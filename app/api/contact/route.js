// app/api/contact/route.js
// Public contact form:
//   POST { name, email, phone, subject, message }     -> validates + emails an OTP to the customer
//   POST { name, email, phone, subject, message, code } -> verifies OTP, saves message, emails admin
// Logged-in customers (auth_token cookie) skip the OTP step and the message is linked to them.
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import dbConnection from "@/lib/db";
import ContactMessage from "@/models/ContactMessage";
import { issueOtp, consumeOtp, normalizeEmail, isValidEmail } from "@/lib/otp";
import { getMailer, newMessageEmail } from "@/lib/mailer";

const fail = (error, status = 400) => NextResponse.json({ success: false, error }, { status });

function readFields(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body?.email);
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 120) : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  return { name, email, phone, subject, message };
}

function validateFields({ name, email, message }) {
  if (!name || name.length > 80) return "Naam likhna zaroori hai.";
  if (!isValidEmail(email)) return "Sahi email address likhein.";
  if (message.length < 5) return "Message kam se kam 5 characters ka ho.";
  if (message.length > 4000) return "Message bohot lamba hai (max 4000 characters).";
  return null;
}

async function saveAndNotify(fields, userId) {
  await dbConnection();
  const saved = await ContactMessage.create({
    userId: userId || "",
    name: fields.name,
    email: fields.email,
    phone: fields.phone,
    subject: fields.subject || "Website enquiry",
    message: fields.message,
  });

  try {
    const { transporter, user } = getMailer();
    await transporter.sendMail({
      from: `"Al Haroon Hardware" <${user}>`,
      to: user,
      replyTo: fields.email,
      subject: `Naya message: ${fields.subject || "Website enquiry"} — ${fields.name}`,
      html: newMessageEmail({ id: String(saved._id), ...fields }),
    });
  } catch (mailError) {
    // The message is already saved, so it is still visible in the dashboard inbox.
    console.error("Admin notification email failed", mailError);
  }
  return saved;
}

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return fail("Invalid request body");
    }

    const fields = readFields(body);
    const validationError = validateFields(fields);
    if (validationError) return fail(validationError);

    // Logged-in customer: no OTP needed, message is tied to the account
    const token = (await cookies()).get("auth_token")?.value;
    const auth = token ? await verifyToken(token) : null;
    if (auth && auth.userId && auth.userId !== "admin") {
      if (normalizeEmail(auth.email) !== fields.email) {
        return fail("Aap apne logged-in email se hi message bhej sakte hain.");
      }
      const saved = await saveAndNotify(fields, String(auth.userId));
      return NextResponse.json({ success: true, message: "Message bhej diya gaya hai. Shukriya!", data: { _id: String(saved._id) } });
    }

    const code = typeof body.code === "string" ? body.code.trim() : "";

    // Step 2: OTP provided -> verify, save and notify admin
    if (code) {
      const result = await consumeOtp({ email: fields.email, code, purpose: "contact" });
      if (!result.ok) return fail(result.error);
      await saveAndNotify(fields, "");
      return NextResponse.json({ success: true, message: "Message bhej diya gaya hai. Shukriya!" });
    }

    // Step 1: no code -> send OTP to the customer
    try {
      const { blocked, wait } = await issueOtp({
        email: fields.email,
        purpose: "contact",
        name: fields.name,
      });
      if (blocked) {
        return NextResponse.json({ success: true, otpRequired: true, message: `Please wait ${wait}s before requesting another code.` });
      }
    } catch (mailError) {
      console.error("Contact OTP email failed", mailError);
      return fail("Verification email bhejne mein masla hua. Email settings check karein.", 502);
    }

    return NextResponse.json({ success: true, otpRequired: true, message: "Verification code aapke email par bhej diya gaya hai." });
  } catch (error) {
    console.error("Contact form failed", error);
    return fail("Message bhejne mein masla hua. Please try again.", 500);
  }
}

// Customer's own message history (with admin replies). Admin can pass ?email= to view any customer.
export async function GET(request) {
  try {
    const token = (await cookies()).get("auth_token")?.value;
    const auth = token ? await verifyToken(token) : null;
    if (!auth) return fail("Please login first.", 401);

    let filter;
    if (auth.role === "admin") {
      const email = normalizeEmail(new URL(request.url).searchParams.get("email") || "");
      if (!isValidEmail(email)) return fail("Email is required.");
      filter = { email };
    } else {
      filter = { email: normalizeEmail(auth.email) };
    }

    await dbConnection();
    const rows = await ContactMessage.find(filter).sort({ createdAt: -1 }).lean();
    const data = rows.map((row) => ({
      _id: String(row._id),
      subject: row.subject,
      message: row.message,
      status: row.status,
      replies: row.replies || [],
      createdAt: row.createdAt,
    }));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Customer messages failed", error);
    return fail("Messages load nahi ho sake.", 500);
  }
}
