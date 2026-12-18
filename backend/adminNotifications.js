import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT id, title, body, created_at AS createdAt, read_at AS readAt
      FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`, [req.admin.id]);
    res.json(rows);
  } catch (error) {
    console.error("Admin notifications error:", error.message);
    res.status(500).json({ message: "Notifications unavailable." });
  }
});

router.patch("/:id/read", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid notification ID." });
  try {
    const [result] = await db.execute("UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND recipient_id = ?", [id, req.admin.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Notification not found." });
    res.status(204).end();
  } catch (error) {
    console.error("Read notification error:", error.message);
    res.status(500).json({ message: "Could not mark notification as read." });
  }
});

export default router;
