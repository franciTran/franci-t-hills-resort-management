import { Router } from "express";
import db from "./config/db.js";
import { requireCustomer } from "./customerAuth.js";
import { notifyActiveStaff } from "./adminNotificationHelper.js";
import { releaseDueRooms } from "./housekeeping.js";
import { readVisitRewardPolicy } from "./visitRewards.js";

const router = Router();
router.use(requireCustomer);

router.get("/visit-reward", async (req, res) => {
  try {
    const policy = await readVisitRewardPolicy(db);
    if (!policy) return res.json(null);
    const [[visit]] = await db.execute(`SELECT v.id, DATE_FORMAT(v.starts_on, '%Y-%m-%d') AS startsOn,
      DATE_FORMAT(v.ends_on, '%Y-%m-%d') AS endsOn,
      v.discount_source_visit_id IS NOT NULL AS usedDiscount,
      (SELECT COALESCE(SUM(p.amount), 0) FROM invoices i JOIN payments p ON p.invoice_id = i.id
        WHERE i.visit_id = v.id AND i.status = 'issued' AND p.status = 'succeeded'
          AND p.currency = ?) AS paidUsd,
      EXISTS (SELECT 1 FROM resort_visits next_visit WHERE next_visit.discount_source_visit_id = v.id) AS rewardClaimed
      FROM resort_visits v WHERE v.customer_id = ? ORDER BY v.starts_on DESC, v.id DESC LIMIT 1`,
    [policy.currency, req.customerId]);
    res.json({ ...policy, latestVisit: visit || null });
  } catch (error) {
    console.error("Visit reward:", error.message);
    res.status(500).json({ message: "Visit reward unavailable." });
  }
});

router.get("/hotel/rooms/:roomTypeCode", async (req, res) => {
  const code = req.params.roomTypeCode;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code) || code.length > 80) {
    return res.status(400).json({ message: "Invalid room category." });
  }
  try {
    await releaseDueRooms();
    const [[type]] = await db.execute("SELECT id FROM room_types WHERE code = ? AND is_active = 1", [code]);
    if (!type) return res.status(404).json({ message: "Room category not found." });
    const [rooms] = await db.execute(`SELECT r.id, r.room_number AS code, r.status,
      r.housekeeping_status AS housekeepingStatus,
      EXISTS (SELECT 1 FROM stay_booking_rooms br JOIN stay_bookings b ON b.id = br.booking_id
        WHERE br.room_id = r.id AND b.status = 'confirmed'
          AND b.arrival_date <= CURRENT_DATE() AND b.departure_date > CURRENT_DATE()) AS reservedToday,
      EXISTS (SELECT 1 FROM stay_booking_rooms br WHERE br.room_id = r.id
        AND br.checked_in_at IS NOT NULL AND br.checked_out_at IS NULL) AS inHouse,
      EXISTS (SELECT 1 FROM room_blocks rb WHERE rb.room_id = r.id
        AND rb.starts_on <= CURRENT_DATE() AND rb.ends_on > CURRENT_DATE()) AS blockedToday
      FROM rooms r WHERE r.room_type_id = ? ORDER BY r.room_number`, [type.id]);
    res.json(rooms);
  } catch (error) {
    console.error("Customer room list:", error.message);
    res.status(500).json({ message: "Rooms unavailable." });
  }
});

router.get("/dining/tables/:areaId", async (req, res) => {
  const areaId = Number(req.params.areaId);
  if (!Number.isSafeInteger(areaId) || areaId < 1) {
    return res.status(400).json({ message: "Invalid dining area." });
  }
  const { date, time } = req.query;
  const hasDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const hasTime = typeof time === "string" && /^\d{2}:\d{2}$/.test(time);
  const targetAt = hasDate && hasTime ? `${date} ${time}:00` : null;
  try {
    const [[area]] = await db.execute("SELECT id FROM dining_areas WHERE id = ? AND is_active = 1", [areaId]);
    if (!area) return res.status(404).json({ message: "Dining area not found." });
    const [tables] = await db.execute(
      `SELECT t.id, t.table_code AS code, t.seats, t.status,
        EXISTS (
          SELECT 1 FROM dining_bookings b
          WHERE b.table_id = t.id
            AND b.status IN ('confirmed', 'requested')
            AND b.preferred_at < DATE_ADD(COALESCE(?, NOW()), INTERVAL 120 MINUTE)
            AND DATE_ADD(b.preferred_at, INTERVAL 120 MINUTE) > COALESCE(?, NOW())
        ) AS reservedInSlot
       FROM dining_tables t
       WHERE t.area_id = ?
       ORDER BY t.seats, t.table_code`,
      [targetAt, targetAt, areaId]
    );
    res.json(tables.map((row) => ({
      id: row.id,
      code: row.code,
      seats: Number(row.seats),
      status: row.status,
      reservedInSlot: Boolean(row.reservedInSlot),
    })));
  } catch (error) {
    console.error("Customer dining tables:", error.message);
    res.status(500).json({ message: "Dining tables unavailable." });
  }
});

router.get("/wellness/options/:serviceId", async (req, res) => {
  const serviceId = Number(req.params.serviceId);
  if (!Number.isSafeInteger(serviceId) || serviceId < 1) {
    return res.status(400).json({ message: "Invalid wellness service." });
  }
  const { date, time } = req.query;
  const hasDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const hasTime = typeof time === "string" && /^\d{2}:\d{2}$/.test(time);
  const targetAt = hasDate && hasTime ? `${date} ${time}:00` : null;
  try {
    const [[service]] = await db.execute(
      "SELECT id, name, name_vi AS nameVI, category, COALESCE(duration_minutes, 60) AS durationMinutes FROM wellness_services WHERE id = ? AND is_active = 1",
      [serviceId]
    );
    if (!service) return res.status(404).json({ message: "Wellness service not found." });
    const [activities] = await db.execute(
      `SELECT id, name, name_vi AS nameVI, description, description_vi AS descriptionVI,
        COALESCE(duration_minutes, ?) AS durationMinutes
       FROM wellness_activities
       WHERE service_id = ? AND is_active = 1
       ORDER BY id`,
      [service.durationMinutes, serviceId]
    );
    const [rooms] = await db.execute(
      `SELECT r.id, r.room_code AS code, r.name, r.service_category AS serviceCategory, r.is_active AS isActive,
        EXISTS (
          SELECT 1 FROM wellness_bookings b
          JOIN wellness_services s ON s.id = b.service_id
          LEFT JOIN wellness_activities a ON a.id = b.activity_id
          WHERE b.wellness_room_id = r.id
            AND b.status IN ('confirmed', 'requested')
            AND b.preferred_at < DATE_ADD(COALESCE(?, NOW()), INTERVAL ? MINUTE)
            AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(a.duration_minutes, s.duration_minutes, 60) MINUTE) > COALESCE(?, NOW())
        ) AS reservedInSlot
       FROM wellness_rooms r
       WHERE (r.service_category IS NULL OR r.service_category = ?)
       ORDER BY r.room_code`,
      [targetAt, Number(service.durationMinutes), targetAt, service.category]
    );
    res.json({
      service,
      activities,
      rooms: rooms.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        serviceCategory: row.serviceCategory,
        isActive: Boolean(row.isActive),
        reservedInSlot: Boolean(row.reservedInSlot),
      })),
    });
  } catch (error) {
    console.error("Customer wellness options:", error.message);
    res.status(500).json({ message: "Wellness options unavailable." });
  }
});

router.get("/notifications", async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT id, title, body, created_at AS createdAt, read_at AS readAt
      FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC, id DESC LIMIT 50`, [req.customerId]);
    res.json(rows);
  } catch (error) { console.error("Customer notifications:", error.message); res.status(500).json({ message: "Notifications unavailable." }); }
});

router.patch("/notifications/read-all", async (req, res) => {
  try {
    await db.execute("UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE recipient_id = ? AND read_at IS NULL", [req.customerId]);
    res.status(204).end();
  } catch (error) {
    console.error("Read all customer notifications:", error.message);
    res.status(500).json({ message: "Could not mark notifications as read." });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid notification ID." });
  try {
    const [result] = await db.execute("UPDATE notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = ? AND recipient_id = ?", [id, req.customerId]);
    if (!result.affectedRows) return res.status(404).json({ message: "Notification not found." });
    res.status(204).end();
  } catch (error) { console.error("Read customer notification:", error.message); res.status(500).json({ message: "Could not mark notification as read." }); }
});

router.get("/membership/benefits", async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT b.id, b.name, b.description FROM memberships m
      JOIN tier_benefits tb ON tb.tier_id = m.tier_id JOIN membership_benefits b ON b.id = tb.benefit_id
      WHERE m.customer_id = ? AND m.starts_on <= CURRENT_DATE()
        AND (m.ends_on IS NULL OR m.ends_on >= CURRENT_DATE()) ORDER BY b.id`, [req.customerId]);
    res.json(rows);
  } catch (error) { console.error("Membership benefits:", error.message); res.status(500).json({ message: "Benefits unavailable." }); }
});

router.get("/points", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT pt.id, pt.points_delta AS pointsDelta, pt.reason, pt.created_at AS createdAt
       FROM point_transactions pt JOIN memberships m ON m.id = pt.membership_id
       WHERE m.customer_id = ? ORDER BY pt.created_at DESC, pt.id DESC`,
      [req.customerId]
    );
    res.json(rows);
  } catch (error) {
    console.error("Points history error:", error.message);
    res.status(500).json({ message: "Points history is temporarily unavailable." });
  }
});

router.get("/support", async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, category, subject, status, created_at AS createdAt FROM support_tickets WHERE customer_id = ? ORDER BY created_at DESC, id DESC",
      [req.customerId]
    );
    res.json(rows);
  } catch (error) {
    console.error("Support history error:", error.message);
    res.status(500).json({ message: "Support requests are temporarily unavailable." });
  }
});

router.get("/support/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid ticket ID." });
  try {
    const [[ticket]] = await db.execute("SELECT id, category, subject, status, created_at AS createdAt FROM support_tickets WHERE id = ? AND customer_id = ?", [id, req.customerId]);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });
    const [messages] = await db.execute("SELECT m.id, m.body, m.created_at AS createdAt, m.author_account_id = ? AS isMine, a.display_name AS author FROM support_messages m JOIN accounts a ON a.id = m.author_account_id WHERE m.ticket_id = ? ORDER BY m.created_at, m.id", [req.customerId, id]);
    res.json({ ...ticket, messages });
  } catch (error) { console.error("Customer ticket detail error:", error.message); res.status(500).json({ message: "Ticket unavailable." }); }
});

router.post("/support/:id/messages", async (req, res) => {
  const id = Number(req.params.id);
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  if (!Number.isSafeInteger(id) || id < 1 || !body || body.length > 10000) return res.status(400).json({ message: "Enter a valid reply." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[ticket]] = await connection.execute("SELECT status FROM support_tickets WHERE id = ? AND customer_id = ? FOR UPDATE", [id, req.customerId]);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });
    const [result] = await connection.execute("INSERT INTO support_messages (ticket_id, author_account_id, body) VALUES (?, ?, ?)", [id, req.customerId, body]);
    if (ticket.status === "resolved") await connection.execute("UPDATE support_tickets SET status = 'open' WHERE id = ?", [id]);
    await notifyActiveStaff(
      connection,
      "Phản hồi hỗ trợ mới / New support reply",
      `Ticket #${id} có tin nhắn mới từ khách hàng. / Ticket #${id} received a new customer message.`
    );
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId, status: "open" });
  } catch (error) { console.error("Customer support reply error:", error.message); res.status(500).json({ message: "Could not save reply." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.post("/support", async (req, res) => {
  const { category, subject, message } = req.body || {};
  const allowed = ["General Inquiry", "Reservations", "Membership", "Account", "Other"];
  if (!allowed.includes(category) || typeof subject !== "string" || !subject.trim() || subject.length > 200 || typeof message !== "string" || !message.trim() || message.length > 10000) {
    return res.status(400).json({ message: "Please check the request details." });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      "INSERT INTO support_tickets (customer_id, category, subject) VALUES (?, ?, ?)",
      [req.customerId, category, subject.trim()]
    );
    await connection.execute(
      "INSERT INTO support_messages (ticket_id, author_account_id, body) VALUES (?, ?, ?)",
      [result.insertId, req.customerId, message.trim()]
    );
    await notifyActiveStaff(
      connection,
      "Yêu cầu hỗ trợ mới / New support ticket",
      `Ticket #${result.insertId}: ${subject.trim()} / Ticket #${result.insertId}: ${subject.trim()}`
    );
    await connection.commit();
    res.status(201).json({ id: result.insertId, status: "open" });
  } catch (error) {
    await connection.rollback();
    console.error("Support request error:", error.message);
    res.status(500).json({ message: "Could not send your request." });
  } finally {
    connection.release();
  }
});

export default router;
