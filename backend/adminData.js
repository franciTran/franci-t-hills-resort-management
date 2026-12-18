import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";
import { releaseDueRooms } from "./housekeeping.js";
import { createReservationRequest } from "./reservations.js";
import { readContactCards, saveContactCards, validContactCards } from "./publicContactSettings.js";
import { golfPhaseSql } from "./golfRoundPhase.js";
import { academyPhaseSql } from "./academyPhase.js";

const router = Router();
router.use(requireAdmin);

const openTeeTimesSql = `SELECT COUNT(*) AS openTeeTimes FROM tee_times t
  JOIN golf_courses c ON c.id = t.course_id
  WHERE t.starts_at >= NOW() AND t.status = 'open' AND c.is_active = 1
    AND t.capacity > (SELECT COALESCE(SUM(b.player_count), 0) FROM golf_bookings b
      WHERE b.tee_time_id = t.id AND b.status = 'confirmed')`;

async function updateOperationalResource(req, res, { table, next, guard }) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid resource ID." });
  const columns = Object.keys(next);
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[current]] = await connection.execute(
      `SELECT ${columns.join(", ")} FROM ${table} WHERE id = ? FOR UPDATE`, [id]
    );
    if (!current) return res.status(404).json({ message: "Resource not found." });
    if (columns.every((column) => current[column] === next[column])) return res.json({ id, ...current });
    if (guard) {
      const reason = await guard(connection, id, current, next);
      if (reason) return res.status(409).json({ message: reason });
    }
    await connection.execute(
      `UPDATE ${table} SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE id = ?`,
      [...columns.map((column) => next[column]), id]
    );
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'resource.updated', ?, ?, ?)",
      [req.admin.id, table, String(id), JSON.stringify({ before: current, after: next })]
    );
    await connection.commit();
    committed = true;
    res.json({ id, ...next });
  } catch (error) {
    console.error(`Update ${table} error:`, error.message);
    res.status(500).json({ message: "Could not update resource." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
}

router.get("/settings", async (_req, res) => {
  try {
    const publicContact = await readContactCards();
    const [[row]] = await db.query("SELECT property_name AS propertyName, contact_email AS contactEmail, contact_phone AS contactPhone, timezone, currency, TIME_FORMAT(check_in_time, '%H:%i') AS checkInTime, TIME_FORMAT(check_out_time, '%H:%i') AS checkOutTime, reservation_window_days AS reservationWindowDays FROM property_settings WHERE id = 1");
    if (!row) {
      return res.json({
        propertyName: "Franci.T Hills Golf & Resort",
        contactEmail: "concierge@francithills.com",
        contactPhone: "+84 28 3899 6868",
        timezone: "Asia/Ho_Chi_Minh",
        currency: "USD",
        checkInTime: "14:00",
        checkOutTime: "12:00",
        reservationWindowDays: 180,
        configured: false,
        publicContact,
      });
    }
    res.json({ ...row, propertyName: "Franci.T Hills Golf & Resort", configured: true, publicContact });
  } catch (error) {
    console.error("Property settings error:", error.message);
    res.status(500).json({ message: "Settings unavailable." });
  }
});

router.put("/settings", async (req, res) => {
  const fixedPropertyName = "Franci.T Hills Golf & Resort";
  const { contactEmail, contactPhone, timezone, currency, checkInTime, checkOutTime, reservationWindowDays, publicContact } = req.body || {};
  const windowDays = reservationWindowDays === "" || reservationWindowDays == null ? null : Number(reservationWindowDays);
  if (typeof timezone !== "string" || !timezone.trim() || timezone.length > 80 || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency) || (contactEmail && (typeof contactEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) || contactEmail.length > 254)) || (contactPhone && (typeof contactPhone !== "string" || contactPhone.length > 30)) || (checkInTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(checkInTime)) || (checkOutTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(checkOutTime)) || (windowDays !== null && (!Number.isInteger(windowDays) || windowDays < 1 || windowDays > 3650)) || (publicContact !== undefined && !validContactCards(publicContact))) {
    return res.status(400).json({ message: "Please check property settings." });
  }
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.execute("INSERT INTO property_settings (id, property_name, contact_email, contact_phone, timezone, currency, check_in_time, check_out_time, reservation_window_days) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE property_name = VALUES(property_name), contact_email = VALUES(contact_email), contact_phone = VALUES(contact_phone), timezone = VALUES(timezone), currency = VALUES(currency), check_in_time = VALUES(check_in_time), check_out_time = VALUES(check_out_time), reservation_window_days = VALUES(reservation_window_days)", [fixedPropertyName, contactEmail?.trim() || null, contactPhone?.trim() || null, timezone.trim(), currency, checkInTime || null, checkOutTime || null, windowDays]);
    if (publicContact !== undefined) await saveContactCards(connection, publicContact);
    await connection.commit();
    res.status(204).end();
  } catch (error) {
    if (connection) await connection.rollback();
    console.error("Save property settings error:", error.message);
    res.status(500).json({ message: "Could not save settings." });
  } finally {
    connection?.release();
  }
});

const lists = {
  wellness: "SELECT b.id, a.display_name AS guest, s.name AS service, b.preferred_at AS scheduledAt, b.status FROM wellness_bookings b JOIN accounts a ON a.id = b.customer_id JOIN wellness_services s ON s.id = b.service_id ORDER BY b.created_at DESC LIMIT 200",
  dining: "SELECT b.id, a.display_name AS guest, d.name AS area, b.preferred_at AS scheduledAt, b.party_size AS partySize, b.status FROM dining_bookings b JOIN accounts a ON a.id = b.customer_id JOIN dining_areas d ON d.id = b.area_id ORDER BY b.created_at DESC LIMIT 200",
  leisure: `SELECT b.id, a.display_name AS guest, e.name AS experience, e.code AS experienceCode,
    b.preferred_at AS scheduledAt,
    CASE WHEN s.id IS NOT NULL THEN TIMESTAMP(DATE(b.preferred_at), s.returns_at)
      ELSE DATE_ADD(b.preferred_at, INTERVAL COALESCE(e.duration_minutes, 0) MINUTE) END AS endsAt,
    b.sailing_slot_id AS sailingSlotId, b.status
    FROM leisure_bookings b JOIN accounts a ON a.id = b.customer_id
    JOIN leisure_experiences e ON e.id = b.experience_id
    LEFT JOIN sailing_daily_slots s ON s.id = b.sailing_slot_id ORDER BY b.created_at DESC LIMIT 200`,
  customers: "SELECT a.id, a.display_name AS name, a.email, c.phone, mt.name AS membership, a.status, a.created_at AS createdAt FROM customer_profiles c JOIN accounts a ON a.id = c.account_id LEFT JOIN memberships m ON m.customer_id = c.account_id AND m.starts_on <= CURRENT_DATE() AND (m.ends_on IS NULL OR m.ends_on >= CURRENT_DATE()) LEFT JOIN membership_tiers mt ON mt.id = m.tier_id ORDER BY a.created_at DESC LIMIT 200",
  invoices: `SELECT i.id, a.display_name AS customer, i.currency, i.gross_amount AS grossAmount,
    i.discount_percent AS discountPercent, i.discount_amount AS discountAmount,
    i.service_charge_percent AS serviceChargePercent, i.service_charge_amount AS serviceChargeAmount,
    i.tax_percent AS taxPercent, i.tax_amount AS taxAmount,
    i.total_amount AS amount, i.status,
    i.issued_at AS issuedAt, (SELECT COALESCE(SUM(p.amount), 0) FROM payments p
    WHERE p.invoice_id = i.id AND p.status = 'succeeded') AS paidAmount,
    CASE WHEN i.stay_booking_id IS NOT NULL THEN 'stay' WHEN i.golf_booking_id IS NOT NULL THEN 'golf'
      WHEN i.wellness_booking_id IS NOT NULL THEN 'wellness' WHEN i.dining_booking_id IS NOT NULL THEN 'dining'
      WHEN i.leisure_booking_id IS NOT NULL THEN 'leisure' WHEN i.academy_request_id IS NOT NULL THEN 'academy'
      ELSE 'membership' END AS bookingType,
    COALESCE(i.stay_booking_id, i.golf_booking_id, i.wellness_booking_id, i.dining_booking_id,
      i.leisure_booking_id, i.academy_request_id, i.membership_id) AS bookingId
    FROM invoices i JOIN accounts a ON a.id = i.customer_id ORDER BY i.id DESC LIMIT 200`,
  payments: "SELECT p.id, p.invoice_id AS invoiceId, p.amount, p.currency, p.status, p.paid_at AS paidAt FROM payments p ORDER BY p.id DESC LIMIT 200",
  expenses: "SELECT id, department, description, amount, currency, status, incurred_on AS incurredOn FROM expenses ORDER BY incurred_on DESC, id DESC LIMIT 200",
  inventory: "SELECT i.id, i.sku, i.name, i.category, i.unit, i.minimum_quantity AS minimumQuantity, COALESCE(SUM(m.quantity_delta), 0) AS balance FROM inventory_items i LEFT JOIN inventory_movements m ON m.item_id = i.id GROUP BY i.id ORDER BY i.name",
  support: "SELECT t.id, a.display_name AS guest, t.category, t.subject, t.status, t.created_at AS createdAt FROM support_tickets t JOIN accounts a ON a.id = t.customer_id ORDER BY t.created_at DESC LIMIT 200",
  inquiries: "SELECT id, first_name AS firstName, last_name AS lastName, email, inquiry_type AS inquiryType, status, created_at AS createdAt FROM inquiries ORDER BY created_at DESC LIMIT 200",
};

router.get("/list/:resource", async (req, res) => {
  const query = lists[req.params.resource];
  if (!query) return res.status(404).json({ message: "Unknown resource." });
  try {
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error("Admin list error:", error.message);
    res.status(500).json({ message: "Records unavailable." });
  }
});

router.get("/reservations", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 'stay' AS type, b.id, a.display_name AS guest, a.email,
       GROUP_CONCAT(DISTINCT rt.name ORDER BY rt.name SEPARATOR ', ') AS service,
       b.arrival_date AS bookedFor, b.status, b.created_at AS createdAt
       FROM stay_bookings b JOIN accounts a ON a.id = b.customer_id
       JOIN stay_booking_rooms br ON br.booking_id = b.id JOIN room_types rt ON rt.id = br.room_type_id
       GROUP BY b.id, a.display_name, a.email, b.arrival_date, b.status, b.created_at
       UNION ALL SELECT 'golf', b.id, a.display_name, a.email, c.name, b.preferred_date, b.status, b.created_at
       FROM golf_bookings b JOIN accounts a ON a.id = b.customer_id JOIN golf_courses c ON c.id = b.course_id
       UNION ALL SELECT 'wellness', b.id, a.display_name, a.email, s.name, DATE(b.preferred_at), b.status, b.created_at
       FROM wellness_bookings b JOIN accounts a ON a.id = b.customer_id JOIN wellness_services s ON s.id = b.service_id
       UNION ALL SELECT 'dining', b.id, a.display_name, a.email, d.name, DATE(b.preferred_at), b.status, b.created_at
       FROM dining_bookings b JOIN accounts a ON a.id = b.customer_id JOIN dining_areas d ON d.id = b.area_id
       UNION ALL SELECT 'leisure', b.id, a.display_name, a.email, e.name, DATE(b.preferred_at), b.status, b.created_at
       FROM leisure_bookings b JOIN accounts a ON a.id = b.customer_id JOIN leisure_experiences e ON e.id = b.experience_id
       UNION ALL SELECT 'academy', b.id, a.display_name, a.email, p.name, DATE(b.preferred_at), b.status, b.created_at
       FROM academy_requests b JOIN accounts a ON a.id = b.customer_id JOIN academy_programs p ON p.id = b.program_id
       ORDER BY createdAt DESC, id DESC`
    );
    const golfIds = rows.filter((row) => row.type === "golf").map((row) => row.id);
    if (golfIds.length) {
      const [phases] = await db.execute(`SELECT b.id, ${golfPhaseSql} AS golfPhase
        FROM golf_bookings b WHERE b.id IN (${golfIds.map(() => "?").join(",")})`, golfIds);
      const byId = new Map(phases.map((entry) => [Number(entry.id), entry.golfPhase]));
      for (const row of rows) if (row.type === "golf") row.golfPhase = byId.get(Number(row.id));
    }
    const academyIds = rows.filter((row) => row.type === "academy").map((row) => row.id);
    if (academyIds.length) {
      const [phases] = await db.execute(`SELECT b.id, ${academyPhaseSql} AS academyPhase
        FROM academy_requests b WHERE b.id IN (${academyIds.map(() => "?").join(",")})`, academyIds);
      const byId = new Map(phases.map((entry) => [Number(entry.id), entry.academyPhase]));
      for (const row of rows) if (row.type === "academy") row.academyPhase = byId.get(Number(row.id));
    }
    res.json(rows);
  } catch (error) {
    console.error("Admin reservations error:", error.message);
    res.status(500).json({ message: "Reservations unavailable." });
  }
});

router.post("/reservations/on-behalf", async (req, res) => {
  const customerId = Number(req.body?.customerId);
  const conversationId = req.body?.conversationId == null || req.body.conversationId === "" ? null : Number(req.body.conversationId);
  if (!["stay", "golf"].includes(req.body?.type) || req.body?.customerConsent !== true || !Number.isSafeInteger(customerId) || customerId < 1
    || (conversationId !== null && (!Number.isSafeInteger(conversationId) || conversationId < 1))) {
    return res.status(400).json({ message: "Choose a customer and a Stay or Golf service." });
  }
  try {
    const [[customer]] = await db.execute("SELECT a.id FROM customer_profiles c JOIN accounts a ON a.id = c.account_id WHERE a.id = ? AND a.status = 'active'", [customerId]);
    if (!customer) return res.status(404).json({ message: "Active customer account not found." });
    if (conversationId) {
      const [[conversation]] = await db.execute("SELECT id FROM ai_conversations WHERE id = ? AND customer_id = ?", [conversationId, customerId]);
      if (!conversation) return res.status(409).json({ message: "The conversation does not belong to this customer." });
    }
    req.customerId = customerId;
    req.adminBooking = { staffId: req.admin.id, conversationId };
    return createReservationRequest(req, res);
  } catch (error) {
    console.error("On behalf reservation error:", error.message);
    return res.status(500).json({ message: "Could not prepare the reservation." });
  }
});

router.get("/reservations/on-behalf/customers", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length > 100) return res.status(400).json({ message: "Search text is too long." });
  try {
    const numericId = /^\d+$/.test(query) && Number.isSafeInteger(Number(query)) ? Number(query) : 0;
    const [rows] = await db.execute(`SELECT a.id, a.display_name AS name, a.email
      FROM customer_profiles c JOIN accounts a ON a.id = c.account_id
      WHERE a.status = 'active' AND (? = '' OR a.id = ? OR a.display_name LIKE ? OR a.email LIKE ?)
      ORDER BY a.display_name LIMIT 30`, [query, numericId, `%${query}%`, `%${query}%`]);
    res.json(rows);
  } catch (error) { console.error("On behalf customer search:", error.message); res.status(500).json({ message: "Customer search unavailable." }); }
});

const reservationDetails = {
  stay: {
    column: "stay_booking_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.arrival_date, '%Y-%m-%d') AS arrivalDate,
      DATE_FORMAT(b.departure_date, '%Y-%m-%d') AS departureDate,
      a.display_name AS guest, a.email, c.phone
      FROM stay_bookings b JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN customer_profiles c ON c.account_id = b.customer_id WHERE b.id = ?`,
    items: `SELECT br.id AS bookingRoomId, rt.name AS roomType, r.room_number AS roomNumber,
      preferred.room_number AS preferredRoomCode, br.guests,
      DATE_FORMAT(br.checked_in_at, '%Y-%m-%d %H:%i') AS checkedInAt,
      DATE_FORMAT(br.checked_out_at, '%Y-%m-%d %H:%i') AS checkedOutAt
      FROM stay_booking_rooms br JOIN room_types rt ON rt.id = br.room_type_id
      LEFT JOIN rooms r ON r.id = br.room_id
      LEFT JOIN rooms preferred ON preferred.id = br.preferred_room_id
      WHERE br.booking_id = ? ORDER BY br.id`,
  },
  golf: {
    column: "golf_booking_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.preferred_date, '%Y-%m-%d') AS preferredDate,
      TIME_FORMAT(b.preferred_time, '%H:%i') AS preferredTime,
      b.player_count AS playerCount, b.tee_time_id AS teeTimeId,
      c.round_minutes AS roundMinutes,
      DATE_FORMAT(b.scheduled_end_at, '%Y-%m-%d %H:%i') AS scheduledEndAt,
      DATE_FORMAT(b.completed_at, '%Y-%m-%d %H:%i') AS completedAt,
      DATE_FORMAT(b.checked_in_at, '%Y-%m-%d %H:%i') AS checkedInAt,
      DATE_FORMAT(b.started_at, '%Y-%m-%d %H:%i') AS startedAt,
      DATE_FORMAT(b.no_show_at, '%Y-%m-%d %H:%i') AS noShowAt,
      ${golfPhaseSql} AS golfPhase,
      staff.display_name AS assignedStaff,
      c.name AS course, a.display_name AS guest, a.email, cp.phone
      FROM golf_bookings b JOIN golf_courses c ON c.id = b.course_id
      JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN accounts staff ON staff.id = b.assigned_staff_id
      LEFT JOIN customer_profiles cp ON cp.account_id = b.customer_id WHERE b.id = ?`,
    items: `SELECT ga.name AS addon, gba.quantity FROM golf_booking_addons gba
      JOIN golf_addons ga ON ga.id = gba.addon_id WHERE gba.booking_id = ? ORDER BY ga.name`,
  },
  wellness: {
    column: "wellness_booking_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i') AS preferredAt,
      s.name AS service, s.duration_minutes AS durationMinutes,
      wr.name AS wellnessRoom, staff.display_name AS therapist,
      a.display_name AS guest, a.email, cp.phone
      FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id
      JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN customer_profiles cp ON cp.account_id = b.customer_id
      LEFT JOIN wellness_rooms wr ON wr.id = b.wellness_room_id
      LEFT JOIN accounts staff ON staff.id = b.therapist_id WHERE b.id = ?`,
  },
  dining: {
    column: "dining_booking_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i') AS preferredAt,
      DATE_FORMAT(DATE_ADD(b.preferred_at, INTERVAL 120 MINUTE), '%Y-%m-%d %H:%i') AS scheduledEndAt,
      b.party_size AS partySize, b.occasion, d.name AS area,
      dt.table_code AS tableCode, server.display_name AS assignedServer,
      a.display_name AS guest, a.email, cp.phone
      FROM dining_bookings b JOIN dining_areas d ON d.id = b.area_id
      JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN customer_profiles cp ON cp.account_id = b.customer_id
      LEFT JOIN dining_tables dt ON dt.id = b.table_id
      LEFT JOIN accounts server ON server.id = b.assigned_server_id WHERE b.id = ?`,
  },
  leisure: {
    column: "leisure_booking_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i') AS preferredAt,
      DATE_FORMAT(CASE WHEN s.id IS NOT NULL THEN TIMESTAMP(DATE(b.preferred_at), s.returns_at)
        ELSE DATE_ADD(b.preferred_at, INTERVAL COALESCE(e.duration_minutes, 0) MINUTE) END, '%Y-%m-%d %H:%i') AS scheduledEndAt,
      b.sailing_slot_id AS sailingSlotId, b.passenger_count AS passengerCount,
      e.code AS experienceCode, e.name AS experience, a.display_name AS guest, a.email, cp.phone
      FROM leisure_bookings b JOIN leisure_experiences e ON e.id = b.experience_id
      LEFT JOIN sailing_daily_slots s ON s.id = b.sailing_slot_id
      JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN customer_profiles cp ON cp.account_id = b.customer_id WHERE b.id = ?`,
  },
  academy: {
    column: "academy_request_id",
    query: `SELECT b.id, b.status, b.notes, b.created_at AS createdAt,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i') AS preferredAt,
      b.skill_level AS skillLevel, b.lesson_format AS lessonFormat,
      b.participant_count AS participantCount, p.name AS program,
      p.duration_minutes AS durationMinutes,
      DATE_FORMAT(b.scheduled_end_at, '%Y-%m-%d %H:%i') AS scheduledEndAt,
      DATE_FORMAT(b.checked_in_at, '%Y-%m-%d %H:%i') AS checkedInAt,
      DATE_FORMAT(b.started_at, '%Y-%m-%d %H:%i') AS startedAt,
      DATE_FORMAT(b.completed_at, '%Y-%m-%d %H:%i') AS completedAt,
      DATE_FORMAT(b.no_show_at, '%Y-%m-%d %H:%i') AS noShowAt,
      ${academyPhaseSql} AS academyPhase,
      staff.display_name AS instructor, a.display_name AS guest, a.email, cp.phone
      FROM academy_requests b JOIN academy_programs p ON p.id = b.program_id
      JOIN accounts a ON a.id = b.customer_id
      LEFT JOIN customer_profiles cp ON cp.account_id = b.customer_id
      LEFT JOIN accounts staff ON staff.id = b.instructor_id WHERE b.id = ?`,
  },
};

router.get("/reservations/:type/:id", async (req, res) => {
  const detail = Object.hasOwn(reservationDetails, req.params.type) ? reservationDetails[req.params.type] : null;
  const id = Number(req.params.id);
  if (!detail || !Number.isSafeInteger(id) || id < 1) return res.status(400).json({ message: "Invalid reservation." });
  try {
    const [[reservation], [contacts], [events], [items], [inventoryItems]] = await Promise.all([
      db.execute(detail.query, [id]),
      db.execute(`SELECT first_name AS firstName, last_name AS lastName, email, phone
        FROM booking_contacts WHERE ${detail.column} = ?`, [id]),
      db.execute(`SELECT e.old_status AS oldStatus, e.new_status AS newStatus, e.reason,
        e.changed_at AS changedAt, a.display_name AS actor
        FROM booking_status_events e LEFT JOIN accounts a ON a.id = e.actor_id
        WHERE e.${detail.column} = ? ORDER BY e.changed_at, e.id`, [id]),
      detail.items ? db.execute(detail.items, [id]) : Promise.resolve([[]]),
      req.params.type === "academy" ? Promise.resolve([[]]) : db.execute(`SELECT bii.item_id AS itemId, i.sku, i.name, i.unit, bii.quantity
        FROM booking_inventory_items bii JOIN inventory_items i ON i.id = bii.item_id
        WHERE bii.${detail.column} = ? ORDER BY i.name`, [id]),
    ]);
    if (!reservation.length) return res.status(404).json({ message: "Reservation not found." });
    res.json({ type: req.params.type, ...reservation[0], contact: contacts[0] || null, events, items, inventoryItems });
  } catch (error) {
    console.error("Admin reservation detail error:", error.message);
    res.status(500).json({ message: "Reservation details unavailable." });
  }
});

router.get("/golf", async (_req, res) => {
  try {
    const [[courses], [teeTimes], [[{ openTeeTimes }]]] = await Promise.all([
      db.query("SELECT id, name, name_vi AS nameVI, holes, is_active AS isActive FROM golf_courses ORDER BY name"),
      db.query("SELECT t.id, t.course_id AS courseId, c.name AS course, t.starts_at AS startsAt, t.capacity, t.status FROM tee_times t JOIN golf_courses c ON c.id = t.course_id WHERE t.starts_at >= NOW() ORDER BY t.starts_at LIMIT 200"),
      db.query(openTeeTimesSql),
    ]);
    res.json({ courses, teeTimes, openTeeTimes });
  } catch (error) {
    console.error("Admin golf error:", error.message);
    res.status(500).json({ message: "Golf operations unavailable." });
  }
});

router.post("/golf/tee-times", async (req, res) => {
  const { courseId, startsAt } = req.body || {};
  const capacity = Number(req.body?.capacity);
  const match = typeof startsAt === "string" && /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(startsAt);
  const validDate = match && !Number.isNaN(Date.parse(`${match[1]}T00:00:00Z`))
    && new Date(`${match[1]}T00:00:00Z`).toISOString().slice(0, 10) === match[1]
    && Number(match[2]) < 24 && Number(match[3]) < 60;
  if (typeof courseId !== "string" || !courseId || courseId.length > 60 || !validDate
    || !Number.isInteger(capacity) || capacity < 1 || capacity > 255) {
    return res.status(400).json({ message: "Check the course, start time and capacity." });
  }
  try {
    const [result] = await db.execute(
      `INSERT INTO tee_times (course_id, starts_at, capacity)
       SELECT id, ?, ? FROM golf_courses WHERE id = ? AND is_active = 1 AND ? > NOW()`,
      [`${match[1]} ${match[2]}:${match[3]}:00`, capacity, courseId, `${match[1]} ${match[2]}:${match[3]}:00`]
    );
    if (!result.affectedRows) return res.status(400).json({ message: "Choose an active course and a future start time." });
    res.status(201).json({ id: result.insertId, courseId, startsAt, capacity, status: "open" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This course already has a Tee Time at that start time." });
    console.error("Create Tee Time error:", error.message);
    res.status(500).json({ message: "Could not save Tee Time." });
  }
});

router.post("/golf/tee-times/batch", async (req, res) => {
  const { courseId, fromDate, firstTime, lastTime } = req.body || {};
  const days = Number(req.body?.days);
  const intervalMinutes = Number(req.body?.intervalMinutes);
  const capacity = Number(req.body?.capacity);
  const validDate = typeof fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fromDate)
    && !Number.isNaN(Date.parse(`${fromDate}T00:00:00Z`))
    && new Date(`${fromDate}T00:00:00Z`).toISOString().slice(0, 10) === fromDate;
  const minuteOfDay = (value) => typeof value === "string" && /^\d{2}:\d{2}$/.test(value) && Number(value.slice(3)) < 60
    ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : NaN;
  const first = minuteOfDay(firstTime);
  const last = minuteOfDay(lastTime);
  if (typeof courseId !== "string" || !courseId || !validDate
    || !Number.isInteger(days) || days < 1 || days > 14
    || !Number.isInteger(intervalMinutes) || intervalMinutes < 10 || intervalMinutes > 120
    || !Number.isInteger(capacity) || capacity < 1 || capacity > 8
    || !Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last > 1439
    || first >= last || (Math.floor((last - first) / intervalMinutes) + 1) * days > 200) {
    return res.status(400).json({ message: "Check course, dates, time range, interval and capacity (maximum 200 slots)." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    const [[course]] = await connection.execute("SELECT id FROM golf_courses WHERE id = ? AND is_active = 1", [courseId]);
    if (!course) return res.status(400).json({ message: "Choose an active golf course." });
    await connection.beginTransaction();
    let created = 0;
    let skipped = 0;
    for (let dayOffset = 0; dayOffset < days; dayOffset++) {
      const day = new Date(`${fromDate}T00:00:00Z`);
      day.setUTCDate(day.getUTCDate() + dayOffset);
      const date = day.toISOString().slice(0, 10);
      for (let minute = first; minute <= last; minute += intervalMinutes) {
        const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
        if (new Date(`${date}T${time}:00+07:00`).getTime() <= Date.now()) { skipped++; continue; }
        const [result] = await connection.execute("INSERT IGNORE INTO tee_times (course_id, starts_at, capacity) VALUES (?, ?, ?)", [courseId, `${date} ${time}:00`, capacity]);
        if (result.affectedRows) created++; else skipped++;
      }
    }
    await connection.commit();
    committed = true;
    res.status(201).json({ courseId, created, skipped });
  } catch (error) {
    console.error("Create Golf Tee Times error:", error.message);
    res.status(500).json({ message: "Could not generate Tee Times." });
  } finally {
    if (!committed) await connection.rollback();
    connection.release();
  }
});

router.patch("/golf/tee-times/:id", async (req, res) => {
  const status = req.body?.status;
  if (!["open", "closed"].includes(status)) return res.status(400).json({ message: "Choose an open or closed status." });
  await updateOperationalResource(req, res, {
    table: "tee_times", next: { status },
    guard: async (connection, id) => {
      const [[future]] = await connection.execute("SELECT id FROM tee_times WHERE id = ? AND starts_at > NOW()", [id]);
      return future ? null : "Past Tee Times cannot be changed.";
    },
  });
});

router.get("/wellness/rooms", async (_req, res) => {
  try {
    const [rooms] = await db.query("SELECT id, room_code AS code, name, service_category AS serviceCategory, is_active AS isActive FROM wellness_rooms ORDER BY room_code");
    res.json(rooms);
  } catch (error) {
    console.error("Wellness rooms error:", error.message);
    res.status(500).json({ message: "Treatment rooms unavailable." });
  }
});

router.post("/wellness/rooms", async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const serviceCategory = typeof req.body?.serviceCategory === "string" && req.body.serviceCategory.trim() ? req.body.serviceCategory.trim() : null;
  if (!code || code.length > 40 || !name || name.length > 150 || (serviceCategory && serviceCategory.length > 80)) {
    return res.status(400).json({ message: "Enter a room code and name." });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO wellness_rooms (room_code, name, service_category) VALUES (?, ?, ?)", [code, name, serviceCategory]
    );
    res.status(201).json({ id: result.insertId, code, name, serviceCategory, isActive: 1 });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This treatment room code already exists." });
    console.error("Create Wellness room error:", error.message);
    res.status(500).json({ message: "Could not save treatment room." });
  }
});

router.patch("/wellness/rooms/:id", async (req, res) => {
  if (typeof req.body?.isActive !== "boolean") return res.status(400).json({ message: "Choose an active or inactive state." });
  await updateOperationalResource(req, res, {
    table: "wellness_rooms", next: { is_active: Number(req.body.isActive) },
    guard: async (connection, id, current, next) => {
      if (next.is_active === current.is_active || next.is_active) return null;
      const [[assigned]] = await connection.execute(
        `SELECT id FROM wellness_bookings WHERE wellness_room_id = ? AND status = 'confirmed'
         AND preferred_at >= NOW() LIMIT 1`, [id]
      );
      return assigned ? "Reassign future confirmed treatments before deactivating this room." : null;
    },
  });
});

router.get("/rooms", async (_req, res) => {
  try {
    await releaseDueRooms();
    const [rooms] = await db.query(`SELECT r.id, r.room_type_id AS roomTypeId, r.room_number AS number,
      t.name AS type, t.name_vi AS typeVI, r.status,
      r.housekeeping_status AS housekeepingStatus, r.housekeeping_ready_at AS housekeepingReadyAt,
      EXISTS (SELECT 1 FROM stay_booking_rooms br JOIN stay_bookings b ON b.id = br.booking_id
        WHERE br.room_id = r.id AND b.status = 'confirmed'
          AND b.arrival_date <= CURRENT_DATE() AND b.departure_date > CURRENT_DATE()) AS occupiedToday,
      EXISTS (SELECT 1 FROM stay_booking_rooms br WHERE br.room_id = r.id
        AND br.checked_in_at IS NOT NULL AND br.checked_out_at IS NULL) AS inHouse,
      EXISTS (SELECT 1 FROM room_blocks rb WHERE rb.room_id = r.id
        AND rb.starts_on <= CURRENT_DATE() AND rb.ends_on > CURRENT_DATE()) AS blockedToday
      FROM rooms r JOIN room_types t ON t.id = r.room_type_id ORDER BY r.room_number`);
    res.json(rooms);
  } catch (error) {
    console.error("Admin rooms error:", error.message);
    res.status(500).json({ message: "Rooms unavailable." });
  }
});

router.post("/rooms", async (req, res) => {
  const { roomTypeId, number, status, housekeepingStatus } = req.body || {};
  const typeId = Number(roomTypeId);
  const roomNumber = typeof number === "string" ? number.trim() : "";
  if (!Number.isSafeInteger(typeId) || typeId < 1 || !roomNumber || roomNumber.length > 40
    || !["active", "maintenance", "inactive"].includes(status)
    || !["ready", "cleaning", "inspection"].includes(housekeepingStatus)) {
    return res.status(400).json({ message: "Check the room category, number and readiness." });
  }
  try {
    const [result] = await db.execute(
      `INSERT INTO rooms (room_type_id, room_number, status, housekeeping_status)
       SELECT id, ?, ?, ? FROM room_types WHERE id = ? AND is_active = 1`,
      [roomNumber, status, housekeepingStatus, typeId]
    );
    if (!result.affectedRows) return res.status(400).json({ message: "Choose an active room category." });
    res.status(201).json({ id: result.insertId, roomTypeId: typeId, number: roomNumber, status, housekeepingStatus });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This room number already exists." });
    console.error("Create room error:", error.message);
    res.status(500).json({ message: "Could not save room." });
  }
});

router.patch("/rooms/:id", async (req, res) => {
  const { status, housekeepingStatus } = req.body || {};
  if (!["active", "maintenance", "inactive"].includes(status)
    || !["ready", "cleaning", "inspection"].includes(housekeepingStatus)) {
    return res.status(400).json({ message: "Choose a valid room and housekeeping status." });
  }
  await updateOperationalResource(req, res, {
    table: "rooms", next: { status, housekeeping_status: housekeepingStatus, housekeeping_ready_at: null },
    guard: async (connection, id, current, next) => {
      if (next.status === current.status || next.status === "active") return null;
      const [[assigned]] = await connection.execute(
        `SELECT b.id FROM stay_booking_rooms br JOIN stay_bookings b ON b.id = br.booking_id
         WHERE br.room_id = ? AND ((br.checked_in_at IS NOT NULL AND br.checked_out_at IS NULL)
           OR (b.status = 'confirmed' AND b.departure_date > CURRENT_DATE())) LIMIT 1`, [id]
      );
      return assigned ? "Reassign future confirmed stays before deactivating this room." : null;
    },
  });
});

router.get("/dining/tables", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT t.id, t.area_id AS areaId, a.name AS area,
      t.table_code AS code, t.seats, t.status
      FROM dining_tables t JOIN dining_areas a ON a.id = t.area_id
      ORDER BY a.name, t.table_code`);
    res.json(rows);
  } catch (error) {
    console.error("Dining tables error:", error.message);
    res.status(500).json({ message: "Tables unavailable." });
  }
});

router.post("/dining/tables", async (req, res) => {
  const { areaId, code, status } = req.body || {};
  const id = Number(areaId);
  const tableCode = typeof code === "string" ? code.trim() : "";
  const seats = Number(req.body?.seats);
  if (!Number.isSafeInteger(id) || id < 1 || !tableCode || tableCode.length > 40
    || !Number.isInteger(seats) || seats < 1 || seats > 65535
    || !["available", "unavailable"].includes(status)) {
    return res.status(400).json({ message: "Check the dining area, table code, seats and status." });
  }
  try {
    const [result] = await db.execute(
      `INSERT INTO dining_tables (area_id, table_code, seats, status)
       SELECT id, ?, ?, ? FROM dining_areas WHERE id = ? AND is_active = 1`,
      [tableCode, seats, status, id]
    );
    if (!result.affectedRows) return res.status(400).json({ message: "Choose an active dining area." });
    res.status(201).json({ id: result.insertId, areaId: id, code: tableCode, seats, status });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This table code already exists." });
    console.error("Create dining table error:", error.message);
    res.status(500).json({ message: "Could not save dining table." });
  }
});

router.patch("/dining/tables/:id", async (req, res) => {
  const status = req.body?.status;
  if (!["available", "unavailable"].includes(status)) return res.status(400).json({ message: "Choose an available or unavailable status." });
  await updateOperationalResource(req, res, {
    table: "dining_tables", next: { status },
    guard: async (connection, id, _current, next) => {
      if (next.status === "available") return null;
      const [[assigned]] = await connection.execute(
        `SELECT id FROM dining_bookings WHERE table_id = ? AND status = 'confirmed'
         AND preferred_at >= NOW() LIMIT 1`, [id]
      );
      return assigned ? "Reassign future confirmed bookings before marking this table unavailable." : null;
    },
  });
});

router.get("/summary", async (_req, res) => {
  try {
    const [[row]] = await db.query(`SELECT
      (SELECT COUNT(*) FROM customer_profiles) AS customers,
      (SELECT COUNT(*) FROM rooms) AS rooms,
      (${openTeeTimesSql}) AS openTeeTimes,
      (SELECT COUNT(*) FROM stay_bookings WHERE status = 'requested') +
      (SELECT COUNT(*) FROM golf_bookings WHERE status = 'requested') +
      (SELECT COUNT(*) FROM wellness_bookings WHERE status = 'requested') +
      (SELECT COUNT(*) FROM dining_bookings WHERE status = 'requested') +
      (SELECT COUNT(*) FROM leisure_bookings WHERE status = 'requested') +
      (SELECT COUNT(*) FROM academy_requests WHERE status = 'requested') AS pendingRequests,
      (SELECT COUNT(*) FROM support_tickets WHERE status = 'open') AS openTickets,
      (SELECT COUNT(*) FROM inquiries WHERE status = 'new') AS newInquiries`);
    res.json(row);
  } catch (error) {
    console.error("Admin summary error:", error.message);
    res.status(500).json({ message: "Summary unavailable." });
  }
});

router.get("/financial-analytics", async (_req, res) => {
  try {
    const [[inventoryTotals], [expenseTotals], [revenueTotals], [byCategory], [recentSpending]] = await Promise.all([
      db.query(
        `SELECT m.currency, COALESCE(SUM(m.quantity_delta * m.unit_cost), 0) AS total
         FROM inventory_movements m
         WHERE m.quantity_delta > 0 AND m.unit_cost IS NOT NULL AND m.currency IS NOT NULL
         GROUP BY m.currency`
      ),
      db.query(
        `SELECT e.currency, COALESCE(SUM(e.amount), 0) AS total
         FROM expenses e
         WHERE e.status <> 'rejected'
         GROUP BY e.currency`
      ),
      db.query(
        `SELECT p.currency, COALESCE(SUM(p.amount), 0) AS total
         FROM payments p
         WHERE p.status = 'succeeded'
         GROUP BY p.currency`
      ),
      db.query(
        `SELECT source, category, currency, COALESCE(SUM(total), 0) AS total
         FROM (
           SELECT 'inventory' AS source, COALESCE(NULLIF(i.category, ''), l.department) AS category,
             m.currency, m.quantity_delta * m.unit_cost AS total
           FROM inventory_movements m
           JOIN inventory_items i ON i.id = m.item_id
           JOIN inventory_locations l ON l.id = m.location_id
           WHERE m.quantity_delta > 0 AND m.unit_cost IS NOT NULL AND m.currency IS NOT NULL
           UNION ALL
           SELECT 'expense' AS source, e.department AS category, e.currency, e.amount AS total
           FROM expenses e
           WHERE e.status <> 'rejected'
         ) AS combined
         GROUP BY source, category, currency
         ORDER BY total DESC`
      ),
      db.query(
        `SELECT source, id, category, description, amount, currency, occurredAt
         FROM (
           SELECT 'inventory' AS source, m.id,
             COALESCE(NULLIF(i.category, ''), l.department) AS category,
             CONCAT(i.name, ' (+', TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM CAST(m.quantity_delta AS CHAR))), ' ', i.unit, ')') AS description,
             ROUND(m.quantity_delta * m.unit_cost, 2) AS amount,
             m.currency,
             m.recorded_at AS occurredAt
           FROM inventory_movements m
           JOIN inventory_items i ON i.id = m.item_id
           JOIN inventory_locations l ON l.id = m.location_id
           WHERE m.quantity_delta > 0 AND m.unit_cost IS NOT NULL AND m.currency IS NOT NULL
           UNION ALL
           SELECT 'expense' AS source, e.id, e.department AS category, e.description,
             e.amount, e.currency, CAST(e.incurred_on AS DATETIME) AS occurredAt
           FROM expenses e
           WHERE e.status <> 'rejected'
         ) AS spending
         ORDER BY occurredAt DESC, id DESC
         LIMIT 20`
      ),
    ]);
    res.json({ inventoryTotals, expenseTotals, revenueTotals, byCategory, recentSpending });
  } catch (error) {
    console.error("Financial analytics error:", error.message);
    res.status(500).json({ message: "Financial analytics unavailable." });
  }
});

export default router;
