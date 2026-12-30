import { Router } from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
const uploadsDir = path.resolve("uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) =>
      cb(null, `${req.user._id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  fileFilter: (req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
      return cb(null, true);
    cb(Object.assign(new Error("Only JPG, PNG and WebP images are allowed"), { status: 400 }));
  },
  limits: { fileSize: 2 * 1024 * 1024 },
});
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
      profilePic: user.profilePic,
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
      profilePic: req.user.profilePic,
    },
  }),
);
router.patch("/profile-picture", protect, upload.single("profilePic"), async (req, res) => {
  if (!req.file)
    return res.status(400).json({ message: "Profile picture is required" });

  const previousPic = req.user.profilePic;
  const profilePic = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { profilePic },
    { new: true, runValidators: true },
  ).select("-password");

  if (previousPic) {
    const previousFilename = previousPic.split("/").pop();
    const previousPath = path.join(uploadsDir, previousFilename);
    if (previousFilename && fs.existsSync(previousPath))
      fs.unlink(previousPath, () => {});
  }

  res.json({ user: {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    profilePic: user.profilePic,
  } });
});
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
        profilePic: user.profilePic,
      },
    });
});
export default router;
