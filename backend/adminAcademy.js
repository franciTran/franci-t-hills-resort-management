import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const dateTime = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) ? `${value.replace("T", " ")}:00` : null;

router.get("/programs", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT id, name, duration_minutes AS durationMinutes, is_active AS isActive
      FROM academy_programs ORDER BY name`);
    res.json(rows);
  } catch (error) {
    console.error("Academy programs error:", error.message);
    res.status(500).json({ message: "Academy programs unavailable." });
  }
});

router.patch("/programs/:id/duration", async (req, res) => {
  const minutes = Number(req.body?.durationMinutes);
  if (!Number.isSafeInteger(minutes) || minutes < 1 || minutes > 65535) {
    return res.status(400).json({ message: "Enter a confirmed lesson duration in minutes." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute("UPDATE academy_programs SET duration_minutes = ? WHERE id = ?", [minutes, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Academy program not found." });
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
      VALUES (?, 'academy.duration_updated', 'academy_programs', ?, ?)`,
    [req.admin.id, req.params.id, JSON.stringify({ durationMinutes: minutes })]);
    await connection.commit();
    committed = true;
    res.json({ id: req.params.id, durationMinutes: minutes });
  } catch (error) {
    console.error("Academy duration update error:", error.message);
    res.status(500).json({ message: "Could not save lesson duration." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.get("/availability", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT v.id, v.instructor_id AS instructorId,
      a.display_name AS instructor, DATE_FORMAT(v.starts_at, '%Y-%m-%d %H:%i') AS startsAt,
      DATE_FORMAT(v.ends_at, '%Y-%m-%d %H:%i') AS endsAt, v.status
      FROM instructor_availability v JOIN accounts a ON a.id = v.instructor_id
      WHERE v.ends_at >= NOW() ORDER BY v.starts_at, a.display_name LIMIT 300`);
    res.json(rows);
  } catch (error) {
    console.error("Instructor availability error:", error.message);
    res.status(500).json({ message: "Instructor schedule unavailable." });
  }
});

router.post("/availability", async (req, res) => {
  const instructorId = validId(req.body?.instructorId);
  const startsAt = dateTime(req.body?.startsAt);
  const endsAt = dateTime(req.body?.endsAt);
  if (!instructorId || !startsAt || !endsAt || endsAt <= startsAt) {
    return res.status(400).json({ message: "Choose an instructor and valid working hours." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[staff]] = await connection.execute(`SELECT a.status, invite.accepted_at AS acceptedAt
      FROM accounts a JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles role ON role.id = ar.role_id AND role.code = 'instructor'
      LEFT JOIN staff_invitations invite ON invite.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [instructorId]);
    if (staff?.status !== "active" || !staff.acceptedAt) {
      return res.status(409).json({ message: "Only activated instructors can receive working hours." });
    }
    const [[{ valid }]] = await connection.execute("SELECT ? > NOW() AND ? > ? AS valid", [startsAt, endsAt, startsAt]);
    if (!valid) return res.status(400).json({ message: "Working hours must be in the future." });
    const [[overlap]] = await connection.execute(`SELECT id FROM instructor_availability
      WHERE instructor_id = ? AND status = 'open' AND starts_at < ? AND ends_at > ? LIMIT 1`,
    [instructorId, endsAt, startsAt]);
    if (overlap) return res.status(409).json({ message: "Working hours overlap an existing shift." });
    const [result] = await connection.execute(`INSERT INTO instructor_availability
      (instructor_id, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?)`,
    [instructorId, startsAt, endsAt, req.admin.id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'instructor.availability_created', 'instructor_availability', ?)`, [req.admin.id, String(result.insertId)]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("Create instructor availability error:", error.message);
    res.status(500).json({ message: "Could not save working hours." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.patch("/availability/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id || req.body?.status !== "closed") return res.status(400).json({ message: "Choose a valid shift to close." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[entry]] = await connection.execute("SELECT instructor_id AS instructorId FROM instructor_availability WHERE id = ?", [id]);
    if (!entry) return res.status(404).json({ message: "Working hours not found." });
    await connection.execute("SELECT id FROM accounts WHERE id = ? FOR UPDATE", [entry.instructorId]);
    const [[shift]] = await connection.execute(`SELECT instructor_id AS instructorId, starts_at AS startsAt,
      ends_at AS endsAt, status FROM instructor_availability WHERE id = ? FOR UPDATE`, [id]);
    if (shift.status !== "open") return res.status(409).json({ message: "Working hours are already closed." });
    const [[assigned]] = await connection.execute(`SELECT id FROM academy_requests
      WHERE instructor_id = ? AND status = 'confirmed' AND preferred_at < ?
        AND COALESCE(scheduled_end_at, DATE_ADD(preferred_at, INTERVAL 1 DAY)) > ? LIMIT 1`,
    [shift.instructorId, shift.endsAt, shift.startsAt]);
    if (assigned) return res.status(409).json({ message: "Reassign confirmed lessons before closing these working hours." });
    await connection.execute("UPDATE instructor_availability SET status = 'closed' WHERE id = ?", [id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'instructor.availability_closed', 'instructor_availability', ?)`, [req.admin.id, String(id)]);
    await connection.commit();
    committed = true;
    res.json({ id, status: "closed" });
  } catch (error) {
    console.error("Close instructor availability error:", error.message);
    res.status(500).json({ message: "Could not close working hours." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.post("/requests/:id/operations", async (req, res) => {
  const id = validId(req.params.id);
  const action = req.body?.action;
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (!id || !["check_in", "start", "complete", "no_show"].includes(action)
    || reason.length > 255 || (action === "no_show" && !reason)) {
    return res.status(400).json({ message: "Choose a valid Academy action and give a reason for a no-show." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[lesson]] = await connection.execute(`SELECT status, instructor_id AS instructorId,
      scheduled_end_at AS scheduledEndAt, checked_in_at AS checkedInAt,
      started_at AS startedAt,
      preferred_at <= DATE_SUB(NOW(), INTERVAL 30 MINUTE) AS noShowEligible
      FROM academy_requests WHERE id = ? FOR UPDATE`, [id]);
    if (!lesson) return res.status(404).json({ message: "Academy request not found." });
    if (lesson.status !== "confirmed" || !lesson.instructorId || !lesson.scheduledEndAt) {
      return res.status(409).json({ message: "Only confirmed lessons with an assigned instructor and duration can be updated." });
    }
    if (action === "check_in" && lesson.checkedInAt) return res.status(409).json({ message: "Learner already checked in." });
    if (action === "start" && (!lesson.checkedInAt || lesson.startedAt)) {
      return res.status(409).json({ message: "Check the learner in before starting the lesson." });
    }
    if (action === "complete" && !lesson.startedAt) {
      return res.status(409).json({ message: "Start the lesson before marking it complete." });
    }
    if (action === "no_show" && (lesson.checkedInAt || !lesson.noShowEligible)) {
      return res.status(409).json({ message: "No-show requires no check-in and at least 30 minutes after the lesson time." });
    }
    if (action === "check_in") await connection.execute("UPDATE academy_requests SET checked_in_at = NOW() WHERE id = ?", [id]);
    if (action === "start") await connection.execute("UPDATE academy_requests SET started_at = NOW() WHERE id = ?", [id]);
    if (action === "complete") {
      await connection.execute("UPDATE academy_requests SET status = 'completed', completed_at = NOW() WHERE id = ?", [id]);
      await connection.execute(`INSERT INTO booking_status_events
        (academy_request_id, old_status, new_status, actor_id, reason)
        VALUES (?, 'confirmed', 'completed', ?, 'Lesson completion confirmed by administrator')`, [id, req.admin.id]);
    }
    if (action === "no_show") {
      await connection.execute("UPDATE academy_requests SET status = 'no_show', no_show_at = NOW() WHERE id = ?", [id]);
      await connection.execute(`INSERT INTO booking_status_events
        (academy_request_id, old_status, new_status, actor_id, reason)
        VALUES (?, 'confirmed', 'no_show', ?, ?)`, [id, req.admin.id, reason]);
    }
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
      VALUES (?, ?, 'academy_requests', ?, ?)`, [req.admin.id, `academy.${action}`, String(id), JSON.stringify({ reason })]);
    await connection.commit();
    committed = true;
    res.json({ id, action, status: action === "complete" ? "completed" : action === "no_show" ? "no_show" : "confirmed" });
  } catch (error) {
    console.error("Academy operation error:", error.message);
    res.status(500).json({ message: "Could not update Academy lesson." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
