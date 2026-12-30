import { Router } from "express";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
const router = Router();
router.use(protect);
router.get("/", async (req, res) => {
  let filter = { isActive: true };
  if (req.query.scope === "allAssignable" && req.user.role === "manager") {
    filter.role = { $in: ["employee", "manager"] };
    filter._id = { $ne: req.user._id };
  } else if (
    req.query.scope === "allAssignable" &&
    req.user.role === "admin"
  ) {
    filter.role = "employee";
  } else if (
    req.query.scope === "allEmployees" &&
    ["admin", "manager"].includes(req.user.role)
  ) {
    filter.role = "employee";
  } else if (req.user.role === "manager") {
    filter = {
      $and: [
        filter,
        { $or: [{ manager: req.user._id }, { _id: req.user._id }] },
      ],
    };
  }
  if (req.user.role === "employee") {
    filter._id = req.user._id;
  }
  const users = await User.find(filter)
    .select("name email role department manager profilePic")
    .populate("manager", "name");
  res.json({ users });
});
router.patch("/:id", async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found" });

  if (req.user.role === "manager") {
    if (
      target.role !== "employee" ||
      target.manager?.toString() !== req.user._id.toString()
    )
      return res
        .status(403)
        .json({ message: "You can only edit your direct reports" });
  } else if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Permission denied" });
  }

  const update = {};
  for (const k of ["name", "email", "department"])
    if (req.body[k] !== undefined) update[k] = req.body[k];

  if (req.user.role === "admin") {
    if (req.body.role !== undefined) {
      if (!["admin", "manager", "employee"].includes(req.body.role))
        return res.status(400).json({ message: "Invalid role" });
      update.role = req.body.role;
    }
    if (req.body.manager !== undefined) update.manager = req.body.manager || null;
  }

  if (update.email) update.email = update.email.toLowerCase();
  if (update.role === "employee" && update.manager) {
    const manager = await User.findById(update.manager);
    if (!manager || manager.role !== "manager")
      return res.status(400).json({ message: "Selected manager is invalid" });
  }
  if (update.role === "manager" && update.manager) {
    const admin = await User.findById(update.manager);
    if (!admin || admin.role !== "admin")
      return res.status(400).json({ message: "Selected admin is invalid" });
  }
  if (update.role && update.role !== "employee" && update.role !== "manager")
    update.manager = null;

  const user = await User.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  }).select("-password");
  res.json({ user });
});

router.delete("/:id", async (req, res) => {
  if (req.user.role !== "admin" && req.user.role !== "manager")
    return res.status(403).json({ message: "Permission denied" });
  if (req.user._id.toString() === req.params.id)
    return res.status(400).json({ message: "You cannot delete your own account" });

  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found" });
  if (
    req.user.role === "manager" &&
    (target.role !== "employee" ||
      target.manager?.toString() !== req.user._id.toString())
  )
    return res
      .status(403)
      .json({ message: "You can only delete your direct reports" });

  await User.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ message: "Team member deleted" });
});
router.patch("/:id/password", async (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Permission denied" });
  const { password } = req.body;
  if (!password || password.length < 8)
    return res
      .status(400)
      .json({ message: "Password must be at least 8 characters" });
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: "User not found" });
  target.password = password;
  await target.save();
  res.json({ message: "Team member password reset successfully" });
});
export default router;
