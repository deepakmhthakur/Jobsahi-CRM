import { Router } from "express";
import Task from "../models/Task.js";
import WorkLog from "../models/WorkLog.js";
import User from "../models/User.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
router.use(protect);
router.get("/dashboard", async (req, res) => {
  let filter = {};
  if (req.user.role === "manager") {
    const team = await User.find({ manager: req.user._id }).select("_id");
    filter = { assignedTo: { $in: [req.user._id, ...team.map((x) => x._id)] } };
  } else if (req.user.role === "employee")
    filter = { assignedTo: req.user._id };
  const [
    total,
    todo,
    inProgress,
    review,
    completed,
    blocked,
    overdue,
    todayLogs,
    employees,
  ] = await Promise.all([
    Task.countDocuments(filter),
    Task.countDocuments({ ...filter, status: "todo" }),
    Task.countDocuments({ ...filter, status: "in_progress" }),
    Task.countDocuments({ ...filter, status: "review" }),
    Task.countDocuments({ ...filter, status: "completed" }),
    Task.countDocuments({ ...filter, status: "blocked" }),
    Task.countDocuments({
      ...filter,
      status: { $ne: "completed" },
      dueDate: { $lt: new Date() },
    }),
    WorkLog.countDocuments({
      user: req.user._id,
      workDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
    req.user.role === "employee"
      ? Promise.resolve(1)
      : User.countDocuments(
          req.user.role === "admin"
            ? { isActive: true, role: "employee" }
            : { manager: req.user._id, isActive: true },
        ),
  ]);
  res.json({
    stats: {
      total,
      todo,
      inProgress,
      review,
      completed,
      blocked,
      overdue,
      todayLogs,
      employees,
    },
  });
});
router.get("/performance", allowRoles("admin", "manager"), async (req, res) => {
  const match =
    req.user.role === "manager"
      ? { manager: req.user._id, role: "employee", isActive: true }
      : { role: "employee", isActive: true };
  const people = await User.find(match).select("name department profilePic");
  const rows = await Promise.all(
    people.map(async (p) => {
      const q = { assignedTo: p._id };
      const [total, completed, overdue, logs] = await Promise.all([
        Task.countDocuments(q),
        Task.countDocuments({ ...q, status: "completed" }),
        Task.countDocuments({
          ...q,
          status: { $ne: "completed" },
          dueDate: { $lt: new Date() },
        }),
        WorkLog.countDocuments({ user: p._id }),
      ]);
      return {
        user: p,
        total,
        completed,
        overdue,
        logs,
        completionRate: total ? Math.round((completed / total) * 100) : 0,
      };
    }),
  );
  res.json({ performance: rows });
});
router.get("/daily", async (req, res) => {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const filter = { workDate: { $gte: start, $lt: end } };
  if (req.user.role === "employee") filter.user = req.user._id;
  else if (req.user.role === "manager") {
    const team = await User.find({ manager: req.user._id }).select("_id");
    filter.user = { $in: [req.user._id, ...team.map((x) => x._id)] };
  }
  const logs = await WorkLog.find(filter)
    .populate("user", "name department role profilePic")
    .populate("task", "title status priority")
    .sort({ workDate: -1, createdAt: -1 });
  res.json({ logs });
});
export default router;
