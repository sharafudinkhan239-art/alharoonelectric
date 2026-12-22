import mongoose from "mongoose";

const OtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, uppercase: true, trim: true, index: true },
    purpose: { type: String, enum: ["login", "register", "contact"], required: true },
    codeHash: { type: String, required: true },
    name: { type: String, default: "", trim: true },
    // The login/register payload captured when the OTP was requested
    payload: { type: Object, default: {} },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.OtpCode || mongoose.model("OtpCode", OtpSchema);
