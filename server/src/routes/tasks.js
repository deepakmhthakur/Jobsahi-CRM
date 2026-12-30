import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import WorkLog from "../models/WorkLog.js";
import AuditLog from "../models/AuditLog.js";
import User from "../models/User.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
router.use(protect);
async function scope(user) {
  if (user.role === "admin") return {};
  if (user.role === "manager") {
    const employees = await User.find({
      role: "employee",
      isActive: true,
    }).select("_id");
    return {
      $or: [
        { assignedTo: { $in: employees.map((employee) => employee._id) } },
        { assignedBy: user._id },
        { assignedTo: user._id },
      ],
    };
  }
  return { assignedTo: user._id };
}
router.get("/", async (req, res) => {
  const filter = { ...(await scope(req.user)) };
  const { status, from, to, assignedTo, priority } = req.query;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignedTo && req.user.role !== "employee")
    filter.assignedTo = assignedTo;
  if (from || to)
    filter.dueDate = {
      ...(from ? { $gte: new Date(from) } : {}),
      ...(to ? { $lte: new Date(to + "T23:59:59.999Z") } : {}),
    };
  const tasks = await Task.find(filter)
    .populate("assignedTo", "name email role")
    .populate("assignedBy", "name")
    .sort({ dueDate: 1, createdAt: -1 });
  res.json({ tasks });
});
router.post("/", allowRoles("admin", "manager"), async (req, res) => {
  const {
    title,
    description,
    assignedTo,
    dueDate,
    priority = "medium",
    workDate,
    category = "General",
  } = req.body;
  if (!title || !assignedTo || !dueDate)
    return res
      .status(400)
      .json({ message: "Title, assignee and due date are required" });
  const assignee = await User.findById(assignedTo);
  const canAssignToAssignee =
    assignee?.isActive &&
    (assignee.role === "employee" ||
      (req.user.role === "manager" &&
        assignee.role === "manager" &&
        String(assignee._id) !== String(req.user._id)));
  if (!canAssignToAssignee)
    return res.status(400).json({ message: "Assignee not found" });
  const task = await Task.create({
    title,
    description,
    assignedTo,
    assignedBy: req.user._id,
    dueDate,
    priority,
    workDate: workDate || new Date(),
    category,
    department: assignee.department,
  });
  await AuditLog.create({
    actor: req.user._id,
    task: task._id,
    action: "created",
    details: `Assigned to ${assignee.name}`,
  });
  res
    .status(201)
    .json({ task: await task.populate(["assignedTo", "assignedBy"]) });
});
router.patch("/:id", async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  const isAssignee = String(task.assignedTo) === String(req.user._id),
    isCreator = String(task.assignedBy) === String(req.user._id),
    isAdmin = req.user.role === "admin";
  if (!isAssignee && !isCreator && !isAdmin)
    return res.status(403).json({ message: "Not allowed" });
  const changes = {};
  if (isAssignee) {
    for (const k of ["status", "progress", "remarks"])
      if (req.body[k] !== undefined) changes[k] = req.body[k];
  }
  if (isCreator || isAdmin) {
    for (const k of [
      "title",
      "description",
      "dueDate",
      "priority",
      "category",
      "assignedTo",
    ])
      if (req.body[k] !== undefined) changes[k] = req.body[k];
  }
  if (
    changes.progress !== undefined &&
    (changes.progress < 0 || changes.progress > 100)
  )
    return res
      .status(400)
      .json({ message: "Progress must be between 0 and 100" });
  if (changes.status === "completed") {
    changes.progress = 100;
    changes.completedAt = new Date();
  } else if (changes.status && changes.status !== "completed") {
    changes.completedAt = null;
  }
  if (changes.assignedTo !== undefined) {
    const assignee = await User.findById(changes.assignedTo);
    const canAssignToAssignee =
      assignee?.isActive &&
      (assignee.role === "employee" ||
        (req.user.role === "manager" &&
          assignee.role === "manager" &&
          String(assignee._id) !== String(req.user._id)));
    if (!canAssignToAssignee)
      return res.status(400).json({ message: "Assignee must be an active employee or manager" });
  }
  Object.assign(task, changes);
  await task.save();
  await AuditLog.create({
    actor: req.user._id,
    task: task._id,
    action: "updated",
    details: JSON.stringify(changes),
  });
  res.json({ task: await task.populate(["assignedTo", "assignedBy"]) });
});
router.post("/:id/logs", async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  if (
    String(task.assignedTo) !== String(req.user._id) &&
    req.user.role === "employee"
  )
    return res.status(403).json({ message: "Not allowed" });
  const { note, hours = 0, progress } = req.body;
  if (!note) return res.status(400).json({ message: "Work note is required" });
  const log = await WorkLog.create({
    task: task._id,
    user: req.user._id,
    note,
    hours,
    progress,
  });
  if (
    progress !== undefined &&
    String(task.assignedTo) === String(req.user._id)
  ) {
    task.progress = progress;
    if (progress === 100) {
      task.status = "completed";
      task.completedAt = new Date();
    } else if (progress > 0 && task.status === "todo")
      task.status = "in_progress";
    await task.save();
  }
  res.status(201).json({ log });
});
router.get("/:id/logs", async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  if (
    req.user.role === "employee" &&
    String(task.assignedTo) !== String(req.user._id)
  )
    return res.status(403).json({ message: "Not allowed" });
  const logs = await WorkLog.find({ task: task._id })
    .populate("user", "name role")
    .sort({ createdAt: -1 });
  res.json({ logs });
});
router.delete("/:id", allowRoles("admin"), async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  await WorkLog.deleteMany({ task: task._id });
  await AuditLog.create({
    actor: req.user._id,
    task: task._id,
    action: "deleted",
    details: task.title,
  });
  res.json({ message: "Task deleted" });
});
export default router;
