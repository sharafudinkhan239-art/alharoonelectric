// app/api/auth/login/route.js
// Staff/admin: verify email + password and issue the session cookie immediately (no OTP).
// Customer: verify email + password, then email a 6-digit OTP.
// The customer session cookie is only issued after /api/auth/login/otp succeeds.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnection from "@/lib/db";
import User from "@/models/User";
import { createToken } from "@/lib/auth";
import { issueOtp, normalizeEmail, isValidEmail } from "@/lib/otp";

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "sharafudinkhan239@gmail.com").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "sharaf333";
const ADMIN_NAME = "sharaf uddin";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail) || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    let payload;

    // 1) Admin account
    if (normalizedEmail === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      payload = { userId: "admin", email: normalizedEmail, name: ADMIN_NAME, role: "admin" };
    } else {
      // 2) Registered customers
      await dbConnection();
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
      }
      payload = {
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role || "user",
      };
    }

    // Staff / admin: sign in directly without OTP
    const isStaff = payload.role === "admin" || payload.role === "staff";
    if (isStaff) {
      const token = await createToken(payload);
      const response = NextResponse.json({
        success: true,
        otpRequired: false,
        message: "Login successful",
        role: payload.role,
        name: payload.name,
      });
      response.cookies.set("auth_token", token, {
        httpOnly: true,
        path: "/",
        maxAge: 60 * 60 * 24,
        sameSite: "lax",
      });
      return response;
    }

    // Customers: send a 6-digit OTP to their email
    try {
      const { blocked, wait } = await issueOtp({
        email: normalizedEmail,
        purpose: "login",
        name: payload.name,
        payload,
      });
      if (blocked) {
        return NextResponse.json(
          { success: true, otpRequired: true, email: normalizedEmail, message: `Please wait ${wait}s before requesting another code.` },
          { status: 200 }
        );
      }
    } catch (mailError) {
      console.error("OTP email failed", mailError);
      return NextResponse.json(
        { error: "OTP email bhejne mein masla hua. Email settings check karein." },
        { status: 502 }
      );
    }

    return NextResponse.json({ success: true, otpRequired: true, email: normalizedEmail });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
