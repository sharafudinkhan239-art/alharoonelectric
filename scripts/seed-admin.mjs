import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

async function seedAdmin() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI not set");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB");

  const db = mongoose.connection;
  const User = db.model(
    "User",
    new mongoose.Schema({
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      role: { type: String, enum: ["user", "admin"], default: "user" },
    })
  );

  const email = "sharafudin khan239@gmail.com";
  const existing = await User.findOne({ email });

  if (existing) {
    console.log("Admin user already exists:", existing.email);
    await mongoose.disconnect();
    process.exit(0);
  }

  const hashedPassword = await bcrypt.hash("sharaf333", 10);

  const user = await User.create({
    name: "sharaf uddin",
    email,
    password: hashedPassword,
    role: "admin",
  });

  console.log("Admin user created:", user.email, "| role:", user.role);
  await mongoose.disconnect();
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
