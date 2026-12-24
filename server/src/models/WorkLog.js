import mongoose from "mongoose";
const workLogSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workDate: { type: Date, default: () => new Date() },
    hours: { type: Number, min: 0, max: 24, default: 0 },
    note: { type: String, required: true, trim: true },
    progress: { type: Number, min: 0, max: 100 },
  },
  { timestamps: true },
);
export default mongoose.model("WorkLog", workLogSchema);
