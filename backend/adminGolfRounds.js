import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

router.post("/:id/operations", async (req, res) => {
  const id = Number(req.params.id);
  const action = req.body?.action;
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (!Number.isSafeInteger(id) || id < 1 || !["check_in", "start", "complete", "no_show"].includes(action)
    || reason.length > 255 || (action === "no_show" && !reason)) {
    return res.status(400).json({ message: "Choose a valid Golf action and give a reason for a no-show." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`SELECT b.status, b.checked_in_at AS checkedInAt,
      b.started_at AS startedAt, b.completed_at AS completedAt, b.no_show_at AS noShowAt,
      t.starts_at AS teeStartsAt, t.starts_at <= DATE_SUB(NOW(), INTERVAL 30 MINUTE) AS noShowEligible
      FROM golf_bookings b LEFT JOIN tee_times t ON t.id = b.tee_time_id
      WHERE b.id = ? FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Golf booking not found." });
    if (booking.status !== "confirmed" || !booking.teeStartsAt) {
      return res.status(409).json({ message: "Only confirmed Golf bookings with a Tee Time can be updated." });
    }
    if (action === "check_in" && booking.checkedInAt) return res.status(409).json({ message: "Guest already checked in." });
    if (action === "start" && (!booking.checkedInAt || booking.startedAt)) {
      return res.status(409).json({ message: "Check the guest in before starting the round." });
    }
    if (action === "complete" && !booking.startedAt) {
      return res.status(409).json({ message: "Start the round before marking it complete." });
    }
    if (action === "no_show" && (booking.checkedInAt || !booking.noShowEligible)) {
      return res.status(409).json({ message: "No-show requires no check-in and at least 30 minutes after the Tee Time." });
    }
    if (action === "check_in") await connection.execute("UPDATE golf_bookings SET checked_in_at = NOW() WHERE id = ?", [id]);
    if (action === "start") await connection.execute("UPDATE golf_bookings SET started_at = NOW() WHERE id = ?", [id]);
    if (action === "complete") {
      await connection.execute("UPDATE golf_bookings SET status = 'completed', completed_at = NOW() WHERE id = ?", [id]);
      await connection.execute(`INSERT INTO booking_status_events
        (golf_booking_id, old_status, new_status, actor_id, reason)
        VALUES (?, 'confirmed', 'completed', ?, 'Round completion confirmed by administrator')`, [id, req.admin.id]);
    }
    if (action === "no_show") {
      await connection.execute("UPDATE golf_bookings SET status = 'no_show', no_show_at = NOW() WHERE id = ?", [id]);
      await connection.execute(`INSERT INTO booking_status_events
        (golf_booking_id, old_status, new_status, actor_id, reason)
        VALUES (?, 'confirmed', 'no_show', ?, ?)`, [id, req.admin.id, reason]);
    }
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
      VALUES (?, ?, 'golf_bookings', ?, ?)`, [req.admin.id, `golf.${action}`, String(id), JSON.stringify({ reason })]);
    await connection.commit();
    committed = true;
    res.json({ id, action, status: action === "complete" ? "completed" : action === "no_show" ? "no_show" : "confirmed" });
  } catch (error) {
    console.error("Golf operation error:", error.message);
    res.status(500).json({ message: "Could not update Golf round." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
