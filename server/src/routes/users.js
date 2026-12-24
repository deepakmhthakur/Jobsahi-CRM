import { Router } from "express";
import User from "../models/User.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
router.use(protect);
router.get("/", async (req, res) => {
  let filter = { isActive: true };
  if (req.user.role === "manager") {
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
    .select("name email role department manager")
    .populate("manager", "name");
  res.json({ users });
});
router.patch("/:id", allowRoles("admin"), async (req, res) => {
  const allowed = ["name", "department", "role", "manager", "isActive"];
  const update = {};
  for (const k of allowed)
    if (req.body[k] !== undefined) update[k] = req.body[k];
  const user = await User.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
});
export default router;
