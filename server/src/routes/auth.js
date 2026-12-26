import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
const tokenFor = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email and password are required" });
  const user = await User.findOne({
    email: email.toLowerCase(),
    isActive: true,
  }).select("+password");
  if (!user || !(await user.comparePassword(password)))
    return res.status(401).json({ message: "Invalid email or password" });
  res.json({
    token: tokenFor(user._id),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});
router.get("/me", protect, (req, res) =>
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      department: req.user.department,
    },
  }),
);
router.patch("/change-password", protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword)
    return res
      .status(400)
      .json({ message: "Current and new password are required" });
  if (newPassword.length < 8)
    return res
      .status(400)
      .json({ message: "New password must be at least 8 characters" });
  const user = await User.findById(req.user._id).select("+password");
  if (!user || !(await user.comparePassword(currentPassword)))
    return res.status(401).json({ message: "Current password is incorrect" });
  user.password = newPassword;
  await user.save();
  res.json({ message: "Password changed successfully" });
});
router.post("/users", protect, allowRoles("admin"), async (req, res) => {
  const {
    name,
    email,
    password,
    role = "employee",
    department = "General",
    manager,
  } = req.body;
  if (!name || !email || !password)
    return res
      .status(400)
      .json({ message: "Name, email and password are required" });
  if (password.length < 8)
    return res
      .status(400)
      .json({ message: "Password must be at least 8 characters" });
  if (!["admin", "manager", "employee"].includes(role))
    return res.status(400).json({ message: "Invalid role" });
  if (manager) {
    const m = await User.findById(manager);
    if (
      (role === "employee" && (!m || m.role !== "manager")) ||
      (role === "manager" && (!m || m.role !== "admin"))
    )
      return res.status(400).json({
        message:
          role === "manager"
            ? "Selected admin is invalid"
            : "Selected manager is invalid",
      });
  }
  const user = await User.create({
    name,
    email,
    password,
    role,
    department,
    manager: manager || null,
  });
  res
    .status(201)
    .json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
      },
    });
});
export default router;
