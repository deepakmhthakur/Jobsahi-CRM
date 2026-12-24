import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
await mongoose.connect(process.env.MONGO_URI);
const email = process.argv[2] || "admin@jobsahicrm.com";
const password = process.argv[3] || "Admin@123";
const name = process.argv[4] || "System Admin";
const existing = await User.findOne({ email });
if (existing) {
  console.log(`Admin already exists: ${email}`);
} else {
  await User.create({
    name,
    email,
    password,
    role: "admin",
    department: "Administration",
  });
  console.log(`Admin created: ${email} / ${password}`);
}
await mongoose.disconnect();
