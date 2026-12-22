// app/api/auth/login/otp/route.js
// Step 2 of login: verify the 6-digit code and only then issue the session cookie.
import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";
import { consumeOtp, normalizeEmail, isValidEmail } from "@/lib/otp";

export async function POST(request) {
  try {
    const { email, code } = await request.json();
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail) || typeof code !== "string") {
      return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
    }

    const result = await consumeOtp({ email: normalizedEmail, code: code.trim(), purpose: "login" });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { payload } = result;
    const token = await createToken(payload);

    const response = NextResponse.json({
      success: true,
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
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
