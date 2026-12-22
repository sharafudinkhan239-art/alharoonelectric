import mongoose from "mongoose";

const ReplySchema = new mongoose.Schema(
  {
    body: { type: String, required: true, trim: true },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ContactMessageSchema = new mongoose.Schema(
  {
    // Set when the customer was logged in (auth_token) while sending the message
    userId: { type: String, default: "", index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: "", trim: true },
    subject: { type: String, default: "Website enquiry", trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: ["unread", "read", "replied"], default: "unread" },
    replies: { type: [ReplySchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.ContactMessage || mongoose.model("ContactMessage", ContactMessageSchema);
