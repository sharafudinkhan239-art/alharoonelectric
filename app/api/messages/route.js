// app/api/messages/route.js
// Admin inbox: list contact messages. DELETE ?id=<id> removes a message.
import { requireAdmin } from "@/lib/admin-auth";
import dbConnection from "@/lib/db";
import ContactMessage from "@/models/ContactMessage";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    await dbConnection();
    const data = await ContactMessage.find({}).sort({ createdAt: -1 });
    return Response.json({ success: true, data });
  } catch (error) {
    console.error("Messages list failed", error);
    return Response.json({ success: false, error: "Unable to load messages." }, { status: 500 });
  }
}

export async function PUT(request) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const body = await request.json();
    if (!body || typeof body.id !== "string" || !/^[a-f\d]{24}$/i.test(body.id)) {
      return Response.json({ success: false, error: "A valid message ID is required" }, { status: 400 });
    }
    const status = body.status === "read" ? "read" : body.status === "unread" ? "unread" : null;
    if (!status) return Response.json({ success: false, error: "Invalid status" }, { status: 400 });

    await dbConnection();
    const data = await ContactMessage.findByIdAndUpdate(body.id, { $set: { status } }, { returnDocument: "after" });
    if (!data) return Response.json({ success: false, error: "Message not found" }, { status: 404 });
    return Response.json({ success: true, data });
  } catch (error) {
    console.error("Message update failed", error);
    return Response.json({ success: false, error: "Unable to update message." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id || !/^[a-f\d]{24}$/i.test(id)) {
      return Response.json({ success: false, error: "A valid message ID is required" }, { status: 400 });
    }
    await dbConnection();
    const data = await ContactMessage.findByIdAndDelete(id);
    if (!data) return Response.json({ success: false, error: "Message not found" }, { status: 404 });
    return Response.json({ success: true });
  } catch (error) {
    console.error("Message delete failed", error);
    return Response.json({ success: false, error: "Unable to delete message." }, { status: 500 });
  }
}
