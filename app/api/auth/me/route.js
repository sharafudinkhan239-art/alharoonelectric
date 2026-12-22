// app/api/auth/me/route.js
// Returns the currently logged-in user from the auth_token cookie (or null).
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function GET() {
  const token = (await cookies()).get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;
  if (!user) {
    return NextResponse.json({ success: true, user: null });
  }
  return NextResponse.json({
    success: true,
    user: { userId: user.userId, email: user.email, name: user.name, role: user.role },
  });
}
