import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const newToken = () => randomBytes(32).toString("base64url");
const tokenHash = (token) => createHash("sha256").update(token).digest("hex");
const dateTime = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) ? value.replace("T", " ") + ":00" : null;

router.get("/availability", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT v.id, v.therapist_id AS therapistId,
      a.display_name AS therapist, DATE_FORMAT(v.starts_at, '%Y-%m-%d %H:%i') AS startsAt,
      DATE_FORMAT(v.ends_at, '%Y-%m-%d %H:%i') AS endsAt, v.status
      FROM therapist_availability v JOIN accounts a ON a.id = v.therapist_id
      WHERE v.ends_at >= NOW() ORDER BY v.starts_at, a.display_name LIMIT 300`);
    res.json(rows);
  } catch (error) {
    console.error("Therapist availability list error:", error.message);
    res.status(500).json({ message: "Therapist schedule unavailable." });
  }
});

router.post("/availability", async (req, res) => {
  const therapistId = validId(req.body?.therapistId);
  const startsAt = dateTime(req.body?.startsAt);
  const endsAt = dateTime(req.body?.endsAt);
  if (!therapistId || !startsAt || !endsAt || endsAt <= startsAt) {
    return res.status(400).json({ message: "Choose a therapist and a valid start/end time." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[staff]] = await connection.execute(`SELECT a.status, i.accepted_at AS acceptedAt
      FROM accounts a JOIN staff_profiles s ON s.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles r ON r.id = ar.role_id AND r.code = 'therapist'
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [therapistId]);
    if (!staff || staff.status !== "active" || !staff.acceptedAt) {
      return res.status(409).json({ message: "Only activated therapists can receive working hours." });
    }
    const [[{ valid }]] = await connection.execute("SELECT ? > NOW() AND ? > ? AS valid", [startsAt, endsAt, startsAt]);
    if (!valid) return res.status(400).json({ message: "Working hours must be in the future." });
    const [[overlap]] = await connection.execute(`SELECT id FROM therapist_availability
      WHERE therapist_id = ? AND status = 'open' AND starts_at < ? AND ends_at > ? LIMIT 1`,
    [therapistId, endsAt, startsAt]);
    if (overlap) return res.status(409).json({ message: "Working hours overlap an existing shift." });
    const [result] = await connection.execute(`INSERT INTO therapist_availability
      (therapist_id, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?)`,
    [therapistId, startsAt, endsAt, req.admin.id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'therapist.availability_created', 'therapist_availability', ?)`, [req.admin.id, String(result.insertId)]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("Create therapist availability error:", error.message);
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
    const [[entry]] = await connection.execute("SELECT therapist_id AS therapistId FROM therapist_availability WHERE id = ?", [id]);
    if (!entry) return res.status(404).json({ message: "Working hours not found." });
    await connection.execute("SELECT id FROM accounts WHERE id = ? FOR UPDATE", [entry.therapistId]);
    const [[shift]] = await connection.execute(`SELECT therapist_id AS therapistId, starts_at AS startsAt,
      ends_at AS endsAt, status FROM therapist_availability WHERE id = ? FOR UPDATE`, [id]);
    if (shift.status !== "open") return res.status(409).json({ message: "Working hours are already closed." });
    const [[confirmed]] = await connection.execute(`SELECT b.id FROM wellness_bookings b
      JOIN wellness_services s ON s.id = b.service_id
      WHERE b.therapist_id = ? AND b.status = 'confirmed'
        AND b.preferred_at < ?
        AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(s.duration_minutes, 1440) MINUTE) > ? LIMIT 1`,
    [shift.therapistId, shift.endsAt, shift.startsAt]);
    if (confirmed) return res.status(409).json({ message: "Reassign confirmed treatments before closing these working hours." });
    await connection.execute("UPDATE therapist_availability SET status = 'closed' WHERE id = ?", [id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'therapist.availability_closed', 'therapist_availability', ?)`, [req.admin.id, String(id)]);
    await connection.commit();
    committed = true;
    res.json({ id, status: "closed" });
  } catch (error) {
    console.error("Close therapist availability error:", error.message);
    res.status(500).json({ message: "Could not close working hours." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.get("/shifts", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT v.id, v.staff_id AS staffId, a.display_name AS staffName,
      DATE_FORMAT(v.starts_at, '%Y-%m-%d %H:%i') AS startsAt,
      DATE_FORMAT(v.ends_at, '%Y-%m-%d %H:%i') AS endsAt, v.status
      FROM staff_shifts v JOIN accounts a ON a.id = v.staff_id
      WHERE v.ends_at >= NOW() ORDER BY v.starts_at, a.display_name LIMIT 300`);
    res.json(rows);
  } catch (error) {
    console.error("Staff shifts error:", error.message);
    res.status(500).json({ message: "Staff shifts unavailable." });
  }
});

router.post("/shifts", async (req, res) => {
  const staffId = validId(req.body?.staffId);
  const startsAt = dateTime(req.body?.startsAt);
  const endsAt = dateTime(req.body?.endsAt);
  if (!staffId || !startsAt || !endsAt || endsAt <= startsAt) {
    return res.status(400).json({ message: "Choose a resort employee and valid working hours." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[staff]] = await connection.execute(`SELECT a.status, i.accepted_at AS acceptedAt
      FROM accounts a JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles role ON role.id = ar.role_id AND role.code IN ('golf_operations','resort_staff')
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [staffId]);
    if (staff?.status !== "active" || !staff.acceptedAt) {
      return res.status(409).json({ message: "Only activated resort or Golf Operations employees can receive shifts." });
    }
    const [[{ valid }]] = await connection.execute("SELECT ? > NOW() AS valid", [startsAt]);
    if (!valid) return res.status(400).json({ message: "Working hours must start in the future." });
    const [[overlap]] = await connection.execute(`SELECT id FROM staff_shifts
      WHERE staff_id = ? AND status = 'open' AND starts_at < ? AND ends_at > ? LIMIT 1`,
    [staffId, endsAt, startsAt]);
    if (overlap) return res.status(409).json({ message: "Working hours overlap an existing shift." });
    const [result] = await connection.execute(`INSERT INTO staff_shifts
      (staff_id, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?)`,
    [staffId, startsAt, endsAt, req.admin.id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'staff.shift_created', 'staff_shifts', ?)`, [req.admin.id, String(result.insertId)]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("Create staff shift error:", error.message);
    res.status(500).json({ message: "Could not save staff shift." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.patch("/shifts/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id || req.body?.status !== "closed") return res.status(400).json({ message: "Choose a valid shift to close." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[entry]] = await connection.execute("SELECT staff_id AS staffId FROM staff_shifts WHERE id = ?", [id]);
    if (!entry) return res.status(404).json({ message: "Shift not found." });
    await connection.execute("SELECT id FROM accounts WHERE id = ? FOR UPDATE", [entry.staffId]);
    const [[shift]] = await connection.execute("SELECT status FROM staff_shifts WHERE id = ? FOR UPDATE", [id]);
    if (shift.status !== "open") return res.status(409).json({ message: "Shift is already closed." });
    const [[golf]] = await connection.execute(`SELECT b.id FROM golf_bookings b
      WHERE b.assigned_shift_id = ? AND b.status = 'confirmed'
        AND (b.scheduled_end_at > NOW() OR (b.started_at IS NOT NULL AND b.completed_at IS NULL)) LIMIT 1`, [id]);
    if (golf) return res.status(409).json({ message: "This shift has a confirmed Golf round. Finish the round first." });
    const [[dining]] = await connection.execute(`SELECT b.id FROM dining_bookings b
      JOIN staff_shifts s ON s.id = ? AND s.staff_id = b.assigned_server_id
      WHERE b.status = 'confirmed' AND b.preferred_at < s.ends_at
        AND DATE_ADD(b.preferred_at, INTERVAL 120 MINUTE) > s.starts_at
        AND DATE_ADD(b.preferred_at, INTERVAL 120 MINUTE) > NOW() LIMIT 1`, [id]);
    if (dining) return res.status(409).json({ message: "This shift covers a confirmed dining booking. Keep the restaurant employee assigned until service ends." });
    await connection.execute("UPDATE staff_shifts SET status = 'closed' WHERE id = ?", [id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
      VALUES (?, 'staff.shift_closed', 'staff_shifts', ?)`, [req.admin.id, String(id)]);
    await connection.commit();
    committed = true;
    res.json({ id, status: "closed" });
  } catch (error) {
    console.error("Close staff shift error:", error.message);
    res.status(500).json({ message: "Could not close shift." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.get("/", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT a.id, a.email, a.display_name AS name, a.status,
      s.job_title AS jobTitle, s.academy_auto_schedule AS academyAutoSchedule,
      i.expires_at AS invitationExpiresAt,
      i.accepted_at AS invitationAcceptedAt,
      MAX(r.code = 'therapist') AS isTherapist,
      MAX(r.code = 'instructor') AS isInstructor,
      MAX(r.code = 'golf_operations') AS isGolfOperations,
      MAX(r.code = 'resort_staff') AS isResortStaff
      FROM staff_profiles s JOIN accounts a ON a.id = s.account_id
      LEFT JOIN account_roles ar ON ar.account_id = a.id
      LEFT JOIN roles r ON r.id = ar.role_id
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      GROUP BY a.id, s.job_title, s.academy_auto_schedule, i.expires_at, i.accepted_at
      ORDER BY a.display_name`);
    const [shifts] = await db.query(`SELECT staff_id AS staffId,
      MAX(CASE WHEN starts_at <= NOW() THEN DATE_FORMAT(ends_at, '%Y-%m-%d %H:%i') END) AS currentShiftEndsAt,
      MIN(CASE WHEN starts_at > NOW() THEN DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i') END) AS nextShiftStartsAt
      FROM (
        SELECT therapist_id AS staff_id, starts_at, ends_at FROM therapist_availability WHERE status = 'open' AND ends_at > NOW()
        UNION ALL SELECT instructor_id, starts_at, ends_at FROM instructor_availability WHERE status = 'open' AND ends_at > NOW()
        UNION ALL SELECT staff_id, starts_at, ends_at FROM staff_shifts WHERE status = 'open' AND ends_at > NOW()
      ) upcoming GROUP BY staff_id`);
    const [serving] = await db.query(`SELECT DISTINCT staff_id AS staffId FROM (
      SELECT b.therapist_id AS staff_id FROM wellness_bookings b
        JOIN wellness_services s ON s.id = b.service_id
        WHERE b.status = 'confirmed' AND b.therapist_id IS NOT NULL
          AND b.preferred_at <= NOW() AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(s.duration_minutes, 1440) MINUTE) > NOW()
      UNION ALL
      SELECT instructor_id FROM academy_requests WHERE status = 'confirmed'
        AND instructor_id IS NOT NULL AND started_at IS NOT NULL AND completed_at IS NULL
      UNION ALL
      SELECT b.assigned_staff_id FROM golf_bookings b JOIN tee_times t ON t.id = b.tee_time_id
        WHERE b.status = 'confirmed' AND b.assigned_staff_id IS NOT NULL
          AND b.started_at IS NOT NULL AND b.completed_at IS NULL
    ) active_service`);
    const shiftByStaff = new Map(shifts.map((shift) => [Number(shift.staffId), shift]));
    const servingIds = new Set(serving.map((person) => Number(person.staffId)));
    res.json(rows.map((person) => {
      const shift = shiftByStaff.get(Number(person.id));
      const specialist = person.isTherapist || person.isInstructor || person.isGolfOperations || person.isResortStaff;
      const dutyStatus = person.status !== 'active' ? 'inactive'
        : servingIds.has(Number(person.id)) ? 'serving'
          : shift?.currentShiftEndsAt ? 'on_shift'
            : specialist ? 'off_shift' : 'not_tracked';
      return { ...person, currentShiftEndsAt: shift?.currentShiftEndsAt || null,
        nextShiftStartsAt: shift?.nextShiftStartsAt || null, dutyStatus };
    }));
  } catch (error) {
    console.error("Staff list error:", error.message);
    res.status(500).json({ message: "Staff directory unavailable." });
  }
});

router.post(["/therapists", "/instructors", "/golf-operations", "/resort-staff"], async (req, res) => {
  const isInstructor = req.path === "/instructors";
  const isGolfOperations = req.path === "/golf-operations";
  const isResortStaff = req.path === "/resort-staff";
  const roleCode = isInstructor ? "instructor" : isGolfOperations ? "golf_operations" : isResortStaff ? "resort_staff" : "therapist";
  const suppliedTitle = typeof req.body?.jobTitle === "string" ? req.body.jobTitle.trim() : "";
  const jobTitle = isInstructor ? "Golf Instructor" : isGolfOperations ? "Golf Operations" : isResortStaff ? suppliedTitle : "Spa Therapist";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !name || name.length > 150 || !jobTitle || jobTitle.length > 100) {
    return res.status(400).json({ message: "Enter the employee's name and valid email." });
  }
  const token = newToken();
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
    const [account] = await connection.execute(
      "INSERT INTO accounts (email, password_hash, display_name, status) VALUES (?, ?, ?, 'disabled')",
      [email, passwordHash, name]
    );
    await connection.execute("INSERT INTO staff_profiles (account_id, job_title) VALUES (?, ?)", [account.insertId, jobTitle]);
    await connection.execute("INSERT INTO roles (code, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)", [roleCode, jobTitle]);
    const [[role]] = await connection.execute("SELECT id FROM roles WHERE code = ?", [roleCode]);
    await connection.execute("INSERT INTO account_roles (account_id, role_id) VALUES (?, ?)", [account.insertId, role.id]);
    await connection.execute(
      "INSERT INTO staff_invitations (account_id, token_hash, expires_at, created_by) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR), ?)",
      [account.insertId, tokenHash(token), req.admin.id]
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id) VALUES (?, 'staff.invited', 'accounts', ?)",
      [req.admin.id, String(account.insertId)]
    );
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [req.admin.id, "Employee invitation created", `${name} (${email}) is awaiting account activation.`]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id: account.insertId, token });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This email already belongs to an account." });
    console.error("Invite employee error:", error.message);
    res.status(500).json({ message: "Could not create employee invitation." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.patch("/:id/academy-auto-schedule", async (req, res) => {
  const id = validId(req.params.id);
  const enabled = req.body?.enabled;
  if (!id || typeof enabled !== "boolean") return res.status(400).json({ message: "Choose an instructor and auto scheduling state." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[instructor]] = await connection.execute(`SELECT a.status, sp.academy_auto_schedule AS enabled,
      i.accepted_at AS acceptedAt FROM accounts a
      JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles r ON r.id = ar.role_id AND r.code = 'instructor'
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [id]);
    if (!instructor) return res.status(404).json({ message: "Instructor not found." });
    if (enabled && (instructor.status !== "active" || !instructor.acceptedAt)) {
      return res.status(409).json({ message: "Activate the instructor account before enabling auto scheduling." });
    }
    if (Boolean(instructor.enabled) !== enabled) {
      await connection.execute("UPDATE staff_profiles SET academy_auto_schedule = ? WHERE account_id = ?", [enabled ? 1 : 0, id]);
      await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
        VALUES (?, 'academy.auto_schedule_updated', 'staff_profiles', ?, ?)`,
      [req.admin.id, String(id), JSON.stringify({ enabled })]);
    }
    await connection.commit();
    committed = true;
    res.json({ id, enabled });
  } catch (error) {
    console.error("Update Academy auto scheduling error:", error.message);
    res.status(500).json({ message: "Could not update auto scheduling." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.post("/:id/invite", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid employee ID." });
  const token = newToken();
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[staff]] = await connection.execute(
      `SELECT a.status, a.display_name AS staffName, a.email AS staffEmail,
        i.accepted_at AS acceptedAt FROM accounts a
       JOIN staff_profiles s ON s.account_id = a.id
       JOIN account_roles ar ON ar.account_id = a.id
       JOIN roles r ON r.id = ar.role_id AND r.code IN ('therapist','instructor','golf_operations','resort_staff')
       JOIN staff_invitations i ON i.account_id = a.id
       WHERE a.id = ? FOR UPDATE`, [id]
    );
    if (!staff) return res.status(404).json({ message: "Employee not found." });
    if (staff.status !== "disabled" || staff.acceptedAt) return res.status(409).json({ message: "Only pending invitations can be renewed." });
    await connection.execute(
      "UPDATE staff_invitations SET token_hash = ?, expires_at = DATE_ADD(NOW(), INTERVAL 24 HOUR), created_by = ?, created_at = NOW() WHERE account_id = ?",
      [tokenHash(token), req.admin.id, id]
    );
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [req.admin.id, "Employee invitation renewed", `${staff.staffName} (${staff.staffEmail}) has a renewed invitation awaiting account activation.`]);
    await connection.commit();
    committed = true;
    res.json({ id, token });
  } catch (error) {
    console.error("Renew employee invitation error:", error.message);
    res.status(500).json({ message: "Could not renew invitation." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.patch("/:id/status", async (req, res) => {
  const id = validId(req.params.id);
  const status = req.body?.status;
  if (!id || !["active", "disabled"].includes(status)) return res.status(400).json({ message: "Choose a valid employee and status." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[staff]] = await connection.execute(
      `SELECT a.status, i.accepted_at AS acceptedAt FROM accounts a
       JOIN staff_profiles s ON s.account_id = a.id
       JOIN account_roles ar ON ar.account_id = a.id
       JOIN roles r ON r.id = ar.role_id AND r.code IN ('therapist','instructor','golf_operations','resort_staff')
       LEFT JOIN staff_invitations i ON i.account_id = a.id
       WHERE a.id = ? FOR UPDATE`, [id]
    );
    if (!staff) return res.status(404).json({ message: "Employee not found." });
    if (staff.status === status) return res.json({ id, status });
    if (status === "active" && !staff.acceptedAt) return res.status(409).json({ message: "The employee must accept the invitation first." });
    if (status === "disabled") {
      const [[future]] = await connection.execute(
        "SELECT id FROM wellness_bookings WHERE therapist_id = ? AND status = 'confirmed' AND preferred_at >= NOW() LIMIT 1", [id]
      );
      if (future) return res.status(409).json({ message: "Reassign future confirmed treatments before disabling this therapist." });
      const [[academy]] = await connection.execute(
        `SELECT id FROM academy_requests WHERE instructor_id = ? AND status = 'confirmed'
          AND (scheduled_end_at > NOW() OR (started_at IS NOT NULL AND completed_at IS NULL)) LIMIT 1`, [id]
      );
      if (academy) return res.status(409).json({ message: "Reassign future confirmed lessons before disabling this instructor." });
      const [[golf]] = await connection.execute(
        `SELECT id FROM golf_bookings WHERE assigned_staff_id = ? AND status = 'confirmed'
          AND (scheduled_end_at > NOW() OR (started_at IS NOT NULL AND completed_at IS NULL)) LIMIT 1`, [id]
      );
      if (golf) return res.status(409).json({ message: "Finish confirmed Golf rounds before disabling this employee." });
    }
    await connection.execute("UPDATE accounts SET status = ? WHERE id = ?", [status, id]);
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'staff.status_updated', 'accounts', ?, ?)",
      [req.admin.id, String(id), JSON.stringify({ before: staff.status, after: status })]
    );
    await connection.commit();
    committed = true;
    res.json({ id, status });
  } catch (error) {
    console.error("Update employee status error:", error.message);
    res.status(500).json({ message: "Could not update employee status." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
