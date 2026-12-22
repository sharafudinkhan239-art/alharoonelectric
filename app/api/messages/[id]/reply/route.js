// app/api/messages/[id]/reply/route.js
// Admin replies to a contact message. The reply is emailed to the customer and stored on the message.
import { requireAdmin } from "@/lib/admin-auth";
import dbConnection from "@/lib/db";
import ContactMessage from "@/models/ContactMessage";
import { getMailer, replyEmail } from "@/lib/mailer";

export async function POST(request, ctx) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await ctx.params;
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return Response.json({ success: false, error: "A valid message ID is required" }, { status: 400 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ success: false, error: "Invalid request body" }, { status: 400 });
    }
    const text = typeof body?.body === "string" ? body.body.trim() : "";
    if (text.length < 2) return Response.json({ success: false, error: "Reply likhna zaroori hai." }, { status: 400 });
    if (text.length > 5000) return Response.json({ success: false, error: "Reply bohot lamba hai (max 5000 characters)." }, { status: 400 });

    await dbConnection();
    const message = await ContactMessage.findById(id);
    if (!message) return Response.json({ success: false, error: "Message not found" }, { status: 404 });

    try {
      const { transporter, user } = getMailer();
      await transporter.sendMail({
        from: `"Al Haroon Hardware" <${user}>`,
        to: message.email,
        replyTo: user,
        subject: `Re: ${message.subject || "Website enquiry"}`,
        html: replyEmail({ name: message.name, subject: message.subject, original: message.message, body: text }),
      });
    } catch (mailError) {
      console.error("Reply email failed", mailError);
      return Response.json({ success: false, error: "Reply email bhejne mein masla hua." }, { status: 502 });
    }

    message.replies.push({ body: text });
    message.status = "replied";
    await message.save();

    return Response.json({ success: true, message: "Reply bhej diya gaya hai.", data: message });
  } catch (error) {
    console.error("Message reply failed", error);
    return Response.json({ success: false, error: "Unable to send reply." }, { status: 500 });
  }
}
