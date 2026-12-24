import mongoose from "mongoose";
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "" },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    department: { type: String, default: "General" },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["todo", "in_progress", "review", "completed", "blocked"],
      default: "todo",
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    dueDate: { type: Date, required: true },
    workDate: { type: Date, default: () => new Date() },
    category: { type: String, default: "General" },
    remarks: { type: String, default: "" },
    attachments: [{ name: String, url: String }],
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
taskSchema.index({ assignedTo: 1, workDate: 1 });
taskSchema.index({ status: 1, dueDate: 1 });
export default mongoose.model("Task", taskSchema);
