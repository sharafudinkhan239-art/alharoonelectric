import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function requireAdmin() {
  const token = (await cookies()).get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;
  if (!user) return { user: null, response: Response.json({ success: false, error: "Please login first" }, { status: 401 }) };
  if (user.role !== "admin") return { user: null, response: Response.json({ success: false, error: "Forbidden: Admins only" }, { status: 403 }) };
  return { user, response: null };
}
