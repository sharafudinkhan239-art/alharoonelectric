// app/api/auth/login/route.js
import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";

const ADMIN_EMAIL = "sharafudinkhan239@gmail.com";
const ADMIN_PASSWORD = "sharaf333";
const ADMIN_NAME = "sharaf uddin";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = await createToken({
      userId: "admin",
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      role: "admin",
    });

    const response = NextResponse.json({
      success: true,
      message: "Login successful",
      role: "admin",
      name: ADMIN_NAME,
    });

    response.cookies.set("auth_token", token, {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
