// app/api/auth/resend-otp/route.js
// Re-sends the login OTP to the same email, but only to a pending OTP record
// that is still valid (so it can't be used to email arbitrary addresses).
import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import OtpCode from "@/models/OtpCode";
import { issueOtp, normalizeEmail, isValidEmail } from "@/lib/otp";

export async function POST(request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    await dbConnection();
    const pending = await OtpCode.findOne({ email: normalizedEmail, purpose: "login" }).sort({ createdAt: -1 });
    if (!pending || pending.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "Please sign in again to request a new code." }, { status: 400 });
    }

    try {
      const { blocked, wait } = await issueOtp({
        email: normalizedEmail,
        purpose: "login",
        name: pending.name,
        payload: pending.payload,
      });
      if (blocked) {
        return NextResponse.json({ success: true, message: `Please wait ${wait}s before requesting another code.` });
      }
    } catch (mailError) {
      console.error("OTP resend failed", mailError);
      return NextResponse.json({ error: "OTP email bhejne mein masla hua. Email settings check karein." }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: "A new code has been sent." });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
