import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    action: String,
    details: String,
  },
  { timestamps: true },
);
export default mongoose.model("AuditLog", schema);
