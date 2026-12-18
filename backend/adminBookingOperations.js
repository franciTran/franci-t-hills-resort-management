import { Router } from "express";
import db from "./config/db.js";
import { releaseDueRooms } from "./housekeeping.js";
import { requireAdmin } from "./adminAuth.js";
import { sailingLocalNow } from "./sailingClock.js";

const router = Router();
router.use(requireAdmin);

const bookingId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const bookingSources = {
  stay: ["stay_bookings", "stay_booking_id"],
  golf: ["golf_bookings", "golf_booking_id"],
  wellness: ["wellness_bookings", "wellness_booking_id"],
  dining: ["dining_bookings", "dining_booking_id"],
  leisure: ["leisure_bookings", "leisure_booking_id"],
  academy: ["academy_requests", "academy_request_id"],
};

const standardServiceSkus = {
  stay: [["RST-AMN-003", 1], ["RST-SLP-004", 1], ["RST-WTR-005", 2], ["RST-TEA-006", 1]],
  golf: [["GLF-HYD-007", 1]],
  wellness: [["SPA-OIL-001", 1], ["SPA-TEA-007", 1]],
  dining: [["BNQ-TBL-008", 1]],
};

async function deductBookingInventory(connection, type, id, adminId, multiplier = 1, extraSkus = []) {
  const source = bookingSources[type];
  if (!source) return null;
  const [, eventColumn] = source;
  const needed = new Map();

  const [selected] = await connection.execute(
    `SELECT bii.item_id AS itemId, bii.quantity, i.name
     FROM booking_inventory_items bii JOIN inventory_items i ON i.id = bii.item_id
     WHERE bii.${eventColumn} = ?`, [id]
  );
  for (const row of selected) {
    needed.set(row.itemId, { qty: (needed.get(row.itemId)?.qty || 0) + Number(row.quantity), name: row.name });
  }

  const defaults = [...(standardServiceSkus[type] || []).map(([sku, qty]) => [sku, qty * multiplier]), ...extraSkus];
  if (defaults.length) {
    const skus = [...new Set(defaults.map(([sku]) => sku))];
    const [rows] = await connection.execute(
      `SELECT id, sku, name FROM inventory_items WHERE sku IN (${skus.map(() => "?").join(", ")})`, skus
    );
    const bySku = new Map(rows.map((r) => [r.sku, r]));
    for (const [sku, qty] of defaults) {
      const item = bySku.get(sku);
      if (item && qty > 0) needed.set(item.id, { qty: (needed.get(item.id)?.qty || 0) + qty, name: item.name });
    }
  }

  for (const [itemId, { qty, name }] of needed) {
    await connection.execute("SELECT id FROM inventory_items WHERE id = ? FOR UPDATE", [itemId]);
    const [locs] = await connection.execute(
      `SELECT location_id AS locationId, COALESCE(SUM(quantity_delta), 0) AS balance
       FROM inventory_movements WHERE item_id = ? GROUP BY location_id HAVING balance > 0 ORDER BY balance DESC`, [itemId]
    );
    const totalAvailable = locs.reduce((sum, l) => sum + Number(l.balance), 0);
    if (totalAvailable < qty) return `Insufficient stock for ${name} (need ${qty}, available ${totalAvailable}).`;
    let remaining = qty;
    for (const loc of locs) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, Number(loc.balance));
      await connection.execute(
        "INSERT INTO inventory_movements (item_id, location_id, quantity_delta, reason, actor_id) VALUES (?, ?, ?, ?, ?)",
        [itemId, loc.locationId, -take, `Confirmed ${type} #${id}`, adminId]
      );
      remaining -= take;
    }
  }
  return null;
}

async function notifyBooking(connection, type, id, status, reason = "") {
  const [viService, enService] = {
    stay: ["Lưu trú", "Stay"],
    golf: ["Golf", "Golf"],
    wellness: ["Chăm sóc sức khỏe", "Wellness"],
    dining: ["Ẩm thực", "Dining"],
    leisure: ["Trải nghiệm", "Experience"],
    academy: ["Học viện Golf", "Golf Academy"],
  }[type] || [type, type];
  const title = status === "confirmed"
    ? "Xác nhận lịch hẹn tại Franci.T Hills / Reservation Confirmed"
    : "Thông báo hủy lịch hẹn / Reservation Cancelled";
  const body = status === "confirmed"
    ? `Yêu cầu đặt dịch vụ ${viService} (mã #${id}) của Quý khách đã được xác nhận. Trân trọng mong được đón tiếp Quý khách tại Franci.T Hills. / Your ${enService} reservation (#${id}) has been confirmed. We look forward to welcoming you at Franci.T Hills.`
    : `Rất tiếc, yêu cầu ${viService} (mã #${id}) chưa thể sắp xếp vào thời gian đã chọn (Lý do: ${reason}). Kính mong Quý khách thông cảm và vui lòng chọn khung giờ khác. / Unfortunately, your ${enService} request (#${id}) could not be arranged (${reason}). We apologize for any inconvenience.`;
  await connection.execute(`INSERT INTO notifications (recipient_id, title, body)
    SELECT customer_id, ?, ? FROM ${bookingSources[type][0]} WHERE id = ?`, [title, body, id]);
}

router.post("/:type/:id/cancel", async (req, res) => {
  const source = bookingSources[req.params.type];
  const id = bookingId(req.params.id);
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
  if (!source || !id || !reason || reason.length > 255) {
    return res.status(400).json({ message: "Choose a request and enter a reason (up to 255 characters)." });
  }
  const [table, eventColumn] = source;
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`SELECT status FROM ${table} WHERE id = ? FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Request not found." });
    if (booking.status !== "requested") return res.status(409).json({ message: "Only pending requests can be cancelled here." });
    await connection.execute(`UPDATE ${table} SET status = 'cancelled' WHERE id = ?`, [id]);
    await connection.execute(`INSERT INTO booking_status_events (${eventColumn}, old_status, new_status, actor_id, reason)
      VALUES (?, 'requested', 'cancelled', ?, ?)`, [id, req.admin.id, reason]);
    await notifyBooking(connection, req.params.type, id, "cancelled", reason);
    await connection.commit();
    committed = true;
    res.json({ type: req.params.type, id, status: "cancelled" });
  } catch (error) {
    console.error("Cancel request error:", error.message);
    res.status(500).json({ message: "Could not cancel request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.post("/leisure/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const verificationNote = typeof req.body?.verificationNote === "string" ? req.body.verificationNote.trim() : "";
  if (!id || verificationNote.length > 255) return res.status(400).json({ message: "Check the confirmation details." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`SELECT b.status, b.preferred_at > NOW() AS isFuture,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d') AS sailingDate,
      DATE_FORMAT(b.preferred_at, '%H:%i') AS sailingDeparture,
      b.sailing_slot_id AS sailingSlotId, b.passenger_count AS passengerCount,
      e.code AS experienceCode, e.pricing_unit AS pricingUnit
      FROM leisure_bookings b JOIN leisure_experiences e ON e.id = b.experience_id WHERE b.id = ? FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Experience request not found." });
    if (booking.status !== "requested") return res.status(409).json({ message: "Only pending experiences can be confirmed." });
    let reason = verificationNote;
    if (booking.experienceCode === "sunset-sailing" && booking.sailingSlotId) {
      const [[slot]] = await connection.execute(`SELECT id, capacity, is_active AS isActive,
        DATE_FORMAT(departs_at, '%H:%i') AS departsAt FROM sailing_daily_slots
        WHERE id = ? AND ? BETWEEN starts_on AND ends_on FOR UPDATE`, [booking.sailingSlotId, booking.sailingDate]);
      if (!slot || !slot.isActive || slot.departsAt !== booking.sailingDeparture || booking.pricingUnit !== "per_person") {
        return res.status(409).json({ message: "This booking is no longer linked to an active published sailing." });
      }
      if (`${booking.sailingDate} ${slot.departsAt}:00` <= await sailingLocalNow(connection)) {
        return res.status(409).json({ message: "The sailing departure has passed." });
      }
      const [[{ reserved }]] = await connection.execute(`SELECT COALESCE(SUM(passenger_count), 0) AS reserved
        FROM leisure_bookings WHERE sailing_slot_id = ? AND DATE(preferred_at) = ?
          AND status IN ('requested', 'confirmed')`, [booking.sailingSlotId, booking.sailingDate]);
      if (Number(reserved) > Number(slot.capacity)) return res.status(409).json({ message: "The sailing is over capacity; review its bookings before confirming." });
      reason = verificationNote || `Confirmed ${booking.passengerCount} seat(s) on daily sailing #${slot.id}.`;
    } else {
      if (!booking.isFuture) return res.status(409).json({ message: "Only upcoming pending experiences can be confirmed." });
      if (!reason) return res.status(400).json({ message: "Record how availability was verified before confirming this experience." });
    }
    const extraSkus = booking.experienceCode === "sunset-sailing" ? [["EXP-BCH-002", 2]] : booking.experienceCode === "whiskey-fireside-tasting" ? [["EXP-FIR-006", 1], ["EXP-CHC-007", 1]] : [];
    const stockError = await deductBookingInventory(connection, "leisure", id, req.admin.id, 1, extraSkus);
    if (stockError) return res.status(409).json({ message: stockError });
    await connection.execute("UPDATE leisure_bookings SET status = 'confirmed' WHERE id = ?", [id]);
    await connection.execute(`INSERT INTO booking_status_events (leisure_booking_id, old_status, new_status, actor_id, reason)
      VALUES (?, 'requested', 'confirmed', ?, ?)`, [id, req.admin.id, reason]);
    await notifyBooking(connection, "leisure", id, "confirmed");
    await connection.commit();
    committed = true;
    res.json({ type: "leisure", id, status: "confirmed" });
  } catch (error) {
    console.error("Confirm leisure request error:", error.message);
    res.status(500).json({ message: "Could not confirm experience request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

router.get("/golf/:id/options", async (req, res) => {
  const id = bookingId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid booking ID." });
  try {
    const [[booking]] = await db.execute(
      `SELECT course_id AS courseId, DATE_FORMAT(preferred_date, '%Y-%m-%d') AS preferredDate,
        TIME_FORMAT(preferred_time, '%H:%i') AS preferredTime, player_count AS playerCount, status
       FROM golf_bookings WHERE id = ?`, [id]
    );
    if (!booking) return res.status(404).json({ message: "Golf request not found." });
    if (booking.status !== "requested") return res.status(409).json({ message: "Only pending requests can be confirmed." });
    const [slots] = await db.execute(
      `SELECT t.id, DATE_FORMAT(t.starts_at, '%Y-%m-%d %H:%i') AS startsAt,
        t.capacity - COALESCE(SUM(confirmed.player_count), 0) AS remaining
       FROM tee_times t LEFT JOIN golf_bookings confirmed
         ON confirmed.tee_time_id = t.id AND confirmed.status = 'confirmed'
       WHERE t.course_id = ? AND DATE(t.starts_at) = ? AND t.starts_at > NOW()
         AND t.status = 'open' AND (? IS NULL OR TIME_FORMAT(t.starts_at, '%H:%i') = ?)
       GROUP BY t.id HAVING remaining >= ? ORDER BY t.starts_at`,
      [booking.courseId, booking.preferredDate, booking.preferredTime, booking.preferredTime, booking.playerCount]
    );
    res.json(slots);
  } catch (error) {
    console.error("Golf confirmation options error:", error.message);
    res.status(500).json({ message: "Tee Time options unavailable." });
  }
});

router.post("/golf/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const teeTimeId = bookingId(req.body?.teeTimeId);
  if (!id || !teeTimeId) return res.status(400).json({ message: "Choose a valid request and Tee Time." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(
      `SELECT course_id AS courseId, DATE_FORMAT(preferred_date, '%Y-%m-%d') AS preferredDate,
        TIME_FORMAT(preferred_time, '%H:%i') AS preferredTime, player_count AS playerCount, status
       FROM golf_bookings WHERE id = ? FOR UPDATE`, [id]
    );
    if (!booking) return res.status(404).json({ message: "Golf request not found." });
    if (booking.status !== "requested") return res.status(409).json({ message: "This request has already been processed." });
    const [[slot]] = await connection.execute(
      `SELECT course_id AS courseId, DATE_FORMAT(starts_at, '%Y-%m-%d') AS startsDate,
        TIME_FORMAT(starts_at, '%H:%i') AS startsTime, starts_at > NOW() AS isFuture,
        capacity, status FROM tee_times WHERE id = ? FOR UPDATE`, [teeTimeId]
    );
    if (!slot || slot.status !== "open" || !slot.isFuture || slot.courseId !== booking.courseId
      || slot.startsDate !== booking.preferredDate
      || (booking.preferredTime && slot.startsTime !== booking.preferredTime)) {
      return res.status(409).json({ message: "This Tee Time does not match the request or is no longer open." });
    }
    const [[{ occupied }]] = await connection.execute(
      "SELECT COALESCE(SUM(player_count), 0) AS occupied FROM golf_bookings WHERE tee_time_id = ? AND status = 'confirmed'",
      [teeTimeId]
    );
    if (Number(occupied) + booking.playerCount > slot.capacity) {
      return res.status(409).json({ message: "This Tee Time no longer has enough capacity." });
    }
    const [[course]] = await connection.execute("SELECT round_minutes AS roundMinutes, holes FROM golf_courses WHERE id = ?", [booking.courseId]);
    const roundMinutes = Number(course?.roundMinutes || (course?.holes <= 9 ? 120 : 240));
    if (!Number.isInteger(roundMinutes) || roundMinutes < 30 || roundMinutes > 600) {
      return res.status(409).json({ message: "Set a valid round duration for this course before confirming." });
    }
    const [[window]] = await connection.execute(
      `SELECT DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i:%s') AS startsAt,
        DATE_FORMAT(DATE_ADD(starts_at, INTERVAL ? MINUTE), '%Y-%m-%d %H:%i:%s') AS endsAt
       FROM tee_times WHERE id = ?`, [roundMinutes, teeTimeId]
    );
    const [staff] = await connection.execute(`SELECT a.id, a.display_name AS name FROM accounts a
      JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles r ON r.id = ar.role_id AND r.code = 'golf_operations'
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      WHERE a.status = 'active' AND (i.account_id IS NULL OR i.accepted_at IS NOT NULL)
      ORDER BY a.id`);
    let assignment = null;
    for (const person of staff) {
      const [[currentStaff]] = await connection.execute("SELECT id, status FROM accounts WHERE id = ? FOR UPDATE", [person.id]);
      if (currentStaff?.status !== "active") continue;
      const [[busy]] = await connection.execute(`SELECT b.id FROM golf_bookings b
        JOIN tee_times t ON t.id = b.tee_time_id
        WHERE b.assigned_staff_id = ? AND b.status = 'confirmed'
          AND b.scheduled_end_at > ? AND t.starts_at < ? LIMIT 1`,
      [person.id, window.startsAt, window.endsAt]);
      if (busy) continue;
      const [shifts] = await connection.execute(`SELECT id,
        DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i:%s') AS startsAt,
        DATE_FORMAT(ends_at, '%Y-%m-%d %H:%i:%s') AS endsAt FROM staff_shifts
        WHERE staff_id = ? AND status = 'open' AND starts_at < ? AND ends_at > ? ORDER BY starts_at`,
      [person.id, window.endsAt, window.startsAt]);
      if (shifts.some((shift) => shift.startsAt > window.startsAt || shift.endsAt < window.endsAt)) continue;
      let shiftId = shifts[0]?.id;
      if (!shiftId) {
        const [created] = await connection.execute(`INSERT INTO staff_shifts
          (staff_id, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?)`,
        [person.id, window.startsAt, window.endsAt, req.admin.id]);
        shiftId = created.insertId;
      }
      assignment = { staffId: person.id, staffName: person.name, shiftId };
      break;
    }
    if (!assignment) return res.status(409).json({ message: "No Golf Operations employee is available for the entire round." });
    const stockError = await deductBookingInventory(connection, "golf", id, req.admin.id, booking.playerCount, [["GLF-TEE-003", 1]]);
    if (stockError) return res.status(409).json({ message: stockError });
    await connection.execute(`UPDATE golf_bookings SET tee_time_id = ?, status = 'confirmed',
      assigned_staff_id = ?, assigned_shift_id = ?, scheduled_end_at = ? WHERE id = ?`,
    [teeTimeId, assignment.staffId, assignment.shiftId, window.endsAt, id]);
    await connection.execute(
      "INSERT INTO booking_status_events (golf_booking_id, old_status, new_status, actor_id) VALUES (?, 'requested', 'confirmed', ?)",
      [id, req.admin.id]
    );
    await notifyBooking(connection, "golf", id, "confirmed");
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [assignment.staffId, "Ca phục vụ Golf / Golf duty assigned", `Golf #${id}: ${booking.preferredDate} ${booking.preferredTime}, ${roundMinutes} phút / minutes.`]);
    await connection.commit();
    committed = true;
    res.json({ type: "golf", id, status: "confirmed", teeTimeId, assignedStaffId: assignment.staffId,
      assignedStaffName: assignment.staffName, roundMinutes });
  } catch (error) {
    console.error("Confirm Golf request error:", error.message);
    res.status(500).json({ message: "Could not confirm Golf request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

const stayRequest = `SELECT DATE_FORMAT(arrival_date, '%Y-%m-%d') AS arrivalDate,
  DATE_FORMAT(departure_date, '%Y-%m-%d') AS departureDate, status,
  arrival_date >= CURRENT_DATE() AS isFuture
  FROM stay_bookings WHERE id = ?`;

const stayRooms = `SELECT br.id AS bookingRoomId, br.room_type_id AS roomTypeId,
  br.preferred_room_id AS preferredRoomId, preferred.room_number AS preferredRoomCode,
  rt.name AS roomType, br.guests FROM stay_booking_rooms br
  JOIN room_types rt ON rt.id = br.room_type_id
  LEFT JOIN rooms preferred ON preferred.id = br.preferred_room_id
  WHERE br.booking_id = ? ORDER BY br.id`;

router.get("/stay/:id/options", async (req, res) => {
  const id = bookingId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid booking ID." });
  try {
    await releaseDueRooms();
    const [[booking], [requestedRooms]] = await Promise.all([
      db.execute(stayRequest, [id]), db.execute(stayRooms, [id]),
    ]);
    if (!booking.length) return res.status(404).json({ message: "Stay request not found." });
    if (booking[0].status !== "requested" || !booking[0].isFuture) {
      return res.status(409).json({ message: "Only upcoming pending stays can be confirmed." });
    }
    const [rooms] = await db.execute(
      `SELECT r.id, r.room_number AS number, r.room_type_id AS roomTypeId,
        r.housekeeping_status AS housekeepingStatus
       FROM rooms r WHERE r.status = 'active'
         AND (? > CURRENT_DATE() OR r.housekeeping_status = 'ready')
         AND NOT EXISTS (SELECT 1 FROM room_blocks block
           WHERE block.room_id = r.id AND block.starts_on < ? AND block.ends_on > ?)
         AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms assigned
           JOIN stay_bookings confirmed ON confirmed.id = assigned.booking_id
           WHERE assigned.room_id = r.id AND confirmed.status = 'confirmed'
             AND confirmed.arrival_date < ? AND confirmed.departure_date > ?)
         AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms in_house WHERE in_house.room_id = r.id
           AND ? <= CURRENT_DATE() AND in_house.checked_in_at IS NOT NULL AND in_house.checked_out_at IS NULL)
       ORDER BY r.room_number`,
      [booking[0].arrivalDate, booking[0].departureDate, booking[0].arrivalDate, booking[0].departureDate, booking[0].arrivalDate, booking[0].arrivalDate]
    );
    res.json({ bookingRooms: requestedRooms, rooms });
  } catch (error) {
    console.error("Stay confirmation options error:", error.message);
    res.status(500).json({ message: "Room options unavailable." });
  }
});

router.post("/stay/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const assignments = req.body?.assignments;
  if (!id || !Array.isArray(assignments) || !assignments.length || assignments.length > 6
    || assignments.some((item) => !bookingId(item?.bookingRoomId) || !bookingId(item?.roomId))) {
    return res.status(400).json({ message: "Assign one physical room to each requested room." });
  }
  const roomIds = assignments.map((item) => Number(item.roomId));
  const bookingRoomIds = assignments.map((item) => Number(item.bookingRoomId));
  if (new Set(roomIds).size !== roomIds.length || new Set(bookingRoomIds).size !== bookingRoomIds.length) {
    return res.status(400).json({ message: "Each physical and requested room can only be assigned once." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await releaseDueRooms();
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`${stayRequest} FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Stay request not found." });
    if (booking.status !== "requested" || !booking.isFuture) {
      return res.status(409).json({ message: "This stay is no longer pending or upcoming." });
    }
    const [requestedRooms] = await connection.execute(`${stayRooms} FOR UPDATE`, [id]);
    if (requestedRooms.length !== assignments.length
      || requestedRooms.some((row) => !bookingRoomIds.includes(row.bookingRoomId))) {
      return res.status(400).json({ message: "The room assignment does not match this stay." });
    }
    if (assignments.some((item) => {
      const preferred = requestedRooms.find((row) => row.bookingRoomId === Number(item.bookingRoomId))?.preferredRoomId;
      return preferred && preferred !== Number(item.roomId);
    })) return res.status(409).json({ message: "A guest selected a specific room. Confirm that room or contact the guest to change the request." });
    const placeholders = roomIds.map(() => "?").join(", ");
    const [rooms] = await connection.execute(
      `SELECT id, room_type_id AS roomTypeId, status, housekeeping_status AS housekeepingStatus FROM rooms
       WHERE id IN (${placeholders}) ORDER BY id FOR UPDATE`, roomIds
    );
    if (rooms.length !== roomIds.length || rooms.some((room) => room.status !== "active"
      || (booking.arrivalDate <= new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }) && room.housekeepingStatus !== "ready"))
      || assignments.some((item) => rooms.find((room) => room.id === Number(item.roomId))?.roomTypeId
        !== requestedRooms.find((row) => row.bookingRoomId === Number(item.bookingRoomId))?.roomTypeId)) {
      return res.status(409).json({ message: "A room is inactive or does not match the requested category." });
    }
    const [[blocked]] = await connection.execute(
      `SELECT id FROM room_blocks WHERE room_id IN (${placeholders})
       AND starts_on < ? AND ends_on > ? LIMIT 1`,
      [...roomIds, booking.departureDate, booking.arrivalDate]
    );
    if (blocked) return res.status(409).json({ message: "A selected room is blocked for these dates." });
    const [[occupied]] = await connection.execute(
      `SELECT assigned.id FROM stay_booking_rooms assigned
       JOIN stay_bookings confirmed ON confirmed.id = assigned.booking_id
       WHERE assigned.room_id IN (${placeholders}) AND confirmed.status = 'confirmed'
         AND confirmed.arrival_date < ? AND confirmed.departure_date > ? LIMIT 1`,
      [...roomIds, booking.departureDate, booking.arrivalDate]
    );
    if (occupied) return res.status(409).json({ message: "A selected room is already booked for these dates." });
    if (booking.arrivalDate <= new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" })) {
      const [[inHouse]] = await connection.execute(`SELECT id FROM stay_booking_rooms WHERE room_id IN (${placeholders})
        AND checked_in_at IS NOT NULL AND checked_out_at IS NULL LIMIT 1`, roomIds);
      if (inHouse) return res.status(409).json({ message: "A guest has not checked out of a selected room." });
    }
    const stockError = await deductBookingInventory(connection, "stay", id, req.admin.id, requestedRooms.length);
    if (stockError) return res.status(409).json({ message: stockError });
    for (const item of assignments) {
      await connection.execute("UPDATE stay_booking_rooms SET room_id = ? WHERE id = ?", [item.roomId, item.bookingRoomId]);
    }
    await connection.execute("UPDATE stay_bookings SET status = 'confirmed' WHERE id = ?", [id]);
    await connection.execute(
      "INSERT INTO booking_status_events (stay_booking_id, old_status, new_status, actor_id) VALUES (?, 'requested', 'confirmed', ?)",
      [id, req.admin.id]
    );
    await notifyBooking(connection, "stay", id, "confirmed");
    await connection.commit();
    committed = true;
    res.json({ type: "stay", id, status: "confirmed", roomIds });
  } catch (error) {
    console.error("Confirm stay request error:", error.message);
    res.status(500).json({ message: "Could not confirm stay request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

const academyRequest = `SELECT b.preferred_at > NOW() AS isFuture,
  DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i:%s') AS preferredAt,
  p.duration_minutes AS durationMinutes, b.status
  FROM academy_requests b JOIN academy_programs p ON p.id = b.program_id WHERE b.id = ?`;

const instructorConflict = `SELECT id FROM academy_requests
  WHERE instructor_id = ? AND status = 'confirmed'
    AND preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
    AND COALESCE(scheduled_end_at, DATE_ADD(preferred_at, INTERVAL 1 DAY)) > ? LIMIT 1`;

router.get("/academy/:id/options", async (req, res) => {
  const id = bookingId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid request ID." });
  try {
    const [[request]] = await db.execute(academyRequest, [id]);
    if (!request) return res.status(404).json({ message: "Academy request not found." });
    if (request.status !== "requested" || !request.isFuture || !request.durationMinutes) {
      return res.status(409).json({ message: "Only upcoming requests with a configured lesson duration can be confirmed." });
    }
    const [instructors] = await db.execute(`SELECT a.id, a.display_name AS name FROM accounts a
      JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles role ON role.id = ar.role_id AND role.code = 'instructor'
      JOIN staff_invitations invite ON invite.account_id = a.id AND invite.accepted_at IS NOT NULL
      WHERE a.status = 'active'
        AND EXISTS (SELECT 1 FROM instructor_availability v WHERE v.instructor_id = a.id
          AND v.status = 'open' AND v.starts_at <= ? AND v.ends_at >= DATE_ADD(?, INTERVAL ? MINUTE))
        AND NOT EXISTS (SELECT 1 FROM academy_requests booked WHERE booked.instructor_id = a.id
          AND booked.status = 'confirmed' AND booked.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
          AND COALESCE(booked.scheduled_end_at, DATE_ADD(booked.preferred_at, INTERVAL 1 DAY)) > ?)
      ORDER BY a.display_name`,
    [request.preferredAt, request.preferredAt, request.durationMinutes,
      request.preferredAt, request.durationMinutes, request.preferredAt]);
    res.json({ instructors, durationMinutes: request.durationMinutes });
  } catch (error) {
    console.error("Academy confirmation options error:", error.message);
    res.status(500).json({ message: "Instructor availability unavailable." });
  }
});

router.post("/academy/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const instructorId = bookingId(req.body?.instructorId);
  if (!id || !instructorId) return res.status(400).json({ message: "Choose a valid Academy request and instructor." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[request]] = await connection.execute(`${academyRequest} FOR UPDATE`, [id]);
    if (!request) return res.status(404).json({ message: "Academy request not found." });
    if (request.status !== "requested" || !request.isFuture || !request.durationMinutes) {
      return res.status(409).json({ message: "This request is not pending, upcoming, or has no configured lesson duration." });
    }
    const [[staff]] = await connection.execute(`SELECT a.status, invite.accepted_at AS acceptedAt
      FROM accounts a JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles role ON role.id = ar.role_id AND role.code = 'instructor'
      LEFT JOIN staff_invitations invite ON invite.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [instructorId]);
    if (staff?.status !== "active" || !staff.acceptedAt) {
      return res.status(409).json({ message: "This instructor is not active." });
    }
    const [[shift]] = await connection.execute(`SELECT id FROM instructor_availability
      WHERE instructor_id = ? AND status = 'open' AND starts_at <= ?
        AND ends_at >= DATE_ADD(?, INTERVAL ? MINUTE) LIMIT 1`,
    [instructorId, request.preferredAt, request.preferredAt, request.durationMinutes]);
    if (!shift) return res.status(409).json({ message: "The instructor has no working hours covering this lesson." });
    const [[occupied]] = await connection.execute(instructorConflict,
      [instructorId, request.preferredAt, request.durationMinutes, request.preferredAt]);
    if (occupied) return res.status(409).json({ message: "The instructor is already teaching at this time." });
    await connection.execute(`UPDATE academy_requests SET instructor_id = ?,
      scheduled_end_at = DATE_ADD(preferred_at, INTERVAL ? MINUTE),
      confirmed_at = NOW(), status = 'confirmed' WHERE id = ?`, [instructorId, request.durationMinutes, id]);
    await connection.execute(`INSERT INTO booking_status_events
      (academy_request_id, old_status, new_status, actor_id)
      VALUES (?, 'requested', 'confirmed', ?)`, [id, req.admin.id]);
    await notifyBooking(connection, "academy", id, "confirmed");
    await connection.commit();
    committed = true;
    res.json({ type: "academy", id, status: "confirmed", instructorId });
  } catch (error) {
    console.error("Confirm Academy request error:", error.message);
    res.status(500).json({ message: "Could not confirm Academy request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

const wellnessRequest = `SELECT b.preferred_at > NOW() AS isFuture,
  DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i:%s') AS preferredAt,
  COALESCE(a.duration_minutes, s.duration_minutes) AS durationMinutes, s.category AS serviceCategory, b.status
  FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id LEFT JOIN wellness_activities a ON a.id = b.activity_id WHERE b.id = ?`;

const wellnessConflict = `SELECT b.id FROM wellness_bookings b
  JOIN wellness_services s ON s.id = b.service_id
  LEFT JOIN wellness_activities a ON a.id = b.activity_id
  WHERE b.status = 'confirmed' AND (b.wellness_room_id = ? OR b.therapist_id = ?)
    AND b.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
    AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(a.duration_minutes, s.duration_minutes, 1440) MINUTE) > ? LIMIT 1`;

router.get("/wellness/:id/options", async (req, res) => {
  const id = bookingId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid booking ID." });
  try {
    const [[booking]] = await db.execute(wellnessRequest, [id]);
    if (!booking) return res.status(404).json({ message: "Wellness request not found." });
    if (booking.status !== "requested" || !booking.isFuture || !booking.durationMinutes) {
      return res.status(409).json({ message: "Only upcoming requests with a configured treatment duration can be confirmed." });
    }
    const [rooms] = await db.execute(`SELECT r.id, r.room_code AS code, r.name
      FROM wellness_rooms r WHERE r.is_active = TRUE
      AND (r.service_category IS NULL OR r.service_category = ?)
      AND NOT EXISTS (SELECT 1 FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id
        LEFT JOIN wellness_activities a ON a.id = b.activity_id
        WHERE b.wellness_room_id = r.id AND b.status = 'confirmed'
          AND b.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
          AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(a.duration_minutes, s.duration_minutes, 1440) MINUTE) > ?)
      ORDER BY r.room_code`, [booking.serviceCategory, booking.preferredAt, booking.durationMinutes, booking.preferredAt]);
    const [therapists] = await db.execute(`SELECT DISTINCT a.id, a.display_name AS name FROM accounts a
      JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id JOIN roles role ON role.id = ar.role_id AND role.code = 'therapist'
      JOIN staff_invitations invite ON invite.account_id = a.id AND invite.accepted_at IS NOT NULL
      WHERE a.status = 'active'
        AND NOT EXISTS (SELECT 1 FROM therapist_availability v WHERE v.therapist_id = a.id
          AND v.status = 'open' AND v.starts_at < DATE_ADD(?, INTERVAL ? MINUTE)
          AND v.ends_at > ? AND (v.starts_at > ? OR v.ends_at < DATE_ADD(?, INTERVAL ? MINUTE)))
        AND NOT EXISTS (SELECT 1 FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id
          LEFT JOIN wellness_activities act ON act.id = b.activity_id
          WHERE b.therapist_id = a.id AND b.status = 'confirmed'
            AND b.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
            AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(act.duration_minutes, s.duration_minutes, 1440) MINUTE) > ?)
      ORDER BY a.display_name`,
    [booking.preferredAt, booking.durationMinutes, booking.preferredAt, booking.preferredAt, booking.preferredAt, booking.durationMinutes,
      booking.preferredAt, booking.durationMinutes, booking.preferredAt]);
    res.json({ rooms, therapists, durationMinutes: booking.durationMinutes });
  } catch (error) {
    console.error("Wellness confirmation options error:", error.message);
    res.status(500).json({ message: "Treatment availability unavailable." });
  }
});

router.post("/wellness/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const roomId = bookingId(req.body?.roomId);
  const therapistId = bookingId(req.body?.therapistId);
  if (!id || !roomId || !therapistId) return res.status(400).json({ message: "Choose a valid treatment room and therapist." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`${wellnessRequest} FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Wellness request not found." });
    if (booking.status !== "requested" || !booking.isFuture || !booking.durationMinutes) {
      return res.status(409).json({ message: "This treatment is not pending, upcoming, or has no configured duration." });
    }
    const [[room]] = await connection.execute("SELECT is_active AS isActive, service_category AS serviceCategory FROM wellness_rooms WHERE id = ? FOR UPDATE", [roomId]);
    if (!room?.isActive || (room.serviceCategory && room.serviceCategory !== booking.serviceCategory)) return res.status(409).json({ message: "This treatment room is unavailable for the service." });
    const [[staff]] = await connection.execute(`SELECT a.status, i.accepted_at AS acceptedAt
      FROM accounts a JOIN staff_profiles sp ON sp.account_id = a.id
      JOIN account_roles ar ON ar.account_id = a.id
      JOIN roles role ON role.id = ar.role_id AND role.code = 'therapist'
      LEFT JOIN staff_invitations i ON i.account_id = a.id
      WHERE a.id = ? FOR UPDATE`, [therapistId]);
    if (staff?.status !== "active" || !staff.acceptedAt) {
      return res.status(409).json({ message: "This therapist is not active." });
    }
    const [[partialShift]] = await connection.execute(`SELECT id FROM therapist_availability
      WHERE therapist_id = ? AND status = 'open'
        AND starts_at < DATE_ADD(?, INTERVAL ? MINUTE) AND ends_at > ?
        AND (starts_at > ? OR ends_at < DATE_ADD(?, INTERVAL ? MINUTE)) LIMIT 1`,
    [therapistId, booking.preferredAt, booking.durationMinutes, booking.preferredAt, booking.preferredAt, booking.preferredAt, booking.durationMinutes]);
    if (partialShift) return res.status(409).json({ message: "This therapist has a working shift that covers only part of the treatment." });
    const [[occupied]] = await connection.execute(wellnessConflict,
      [roomId, therapistId, booking.preferredAt, booking.durationMinutes, booking.preferredAt]);
    if (occupied) return res.status(409).json({ message: "The treatment room or therapist is already booked at this time." });
    const [[shift]] = await connection.execute(`SELECT id FROM therapist_availability
      WHERE therapist_id = ? AND status = 'open' AND starts_at <= ?
        AND ends_at >= DATE_ADD(?, INTERVAL ? MINUTE) LIMIT 1`,
    [therapistId, booking.preferredAt, booking.preferredAt, booking.durationMinutes]);
    if (!shift) {
      const [createdShift] = await connection.execute(`INSERT INTO therapist_availability
        (therapist_id, starts_at, ends_at, created_by)
        VALUES (?, ?, DATE_ADD(?, INTERVAL ? MINUTE), ?)`,
      [therapistId, booking.preferredAt, booking.preferredAt, booking.durationMinutes, req.admin.id]);
      await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id)
        VALUES (?, 'therapist.availability_created', 'therapist_availability', ?)`,
      [req.admin.id, String(createdShift.insertId)]);
    }
    const stockError = await deductBookingInventory(connection, "wellness", id, req.admin.id, 1);
    if (stockError) return res.status(409).json({ message: stockError });
    await connection.execute(`UPDATE wellness_bookings SET wellness_room_id = ?, therapist_id = ?,
      confirmed_at = NOW(), status = 'confirmed' WHERE id = ?`, [roomId, therapistId, id]);
    await connection.execute(`INSERT INTO booking_status_events
      (wellness_booking_id, old_status, new_status, actor_id)
      VALUES (?, 'requested', 'confirmed', ?)`, [id, req.admin.id]);
    await notifyBooking(connection, "wellness", id, "confirmed");
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [therapistId, "Ca trị liệu Spa / Spa treatment assigned", `Spa #${id}: ${booking.preferredAt}, ${booking.durationMinutes} phút / minutes.`]);
    await connection.commit();
    committed = true;
    res.json({ type: "wellness", id, status: "confirmed", roomId, therapistId });
  } catch (error) {
    console.error("Confirm Wellness request error:", error.message);
    res.status(500).json({ message: "Could not confirm Wellness request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

const diningDurationMinutes = 120;
const diningArrivalGraceMinutes = 15;
const validDiningStart = (preferredAt) => / (17:(00|30)|18:(00|30)|19:(00|30)|20:00):00$/.test(preferredAt);
const diningMaxConcurrentTablesPerServer = 4;
async function assignDiningServer(connection, preferredAt, adminId) {
  const [servers] = await connection.execute(`SELECT a.id, a.display_name AS name FROM accounts a
    JOIN staff_profiles sp ON sp.account_id = a.id
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE a.status = 'active' AND r.code = 'resort_staff'
      AND (sp.job_title LIKE '%Nhà hàng%' OR sp.job_title LIKE '%Restaurant%')
    ORDER BY a.id FOR UPDATE`);
  const day = preferredAt.slice(0, 10);
  const shiftStart = `${day} 17:00:00`;
  const shiftEnd = `${day} 22:00:00`;
  for (const server of servers) {
    const [[{ assigned }]] = await connection.execute(`SELECT COUNT(*) AS assigned FROM dining_bookings
      WHERE assigned_server_id = ? AND status = 'confirmed'
        AND preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
        AND DATE_ADD(preferred_at, INTERVAL ? MINUTE) > ?`,
    [server.id, preferredAt, diningDurationMinutes, diningDurationMinutes, preferredAt]);
    if (Number(assigned) >= diningMaxConcurrentTablesPerServer) continue;
    const [[covering]] = await connection.execute(`SELECT id FROM staff_shifts WHERE staff_id = ? AND status = 'open'
      AND starts_at <= ? AND ends_at >= DATE_ADD(?, INTERVAL ? MINUTE) LIMIT 1`,
    [server.id, preferredAt, preferredAt, diningDurationMinutes]);
    if (!covering) {
      const [[overlap]] = await connection.execute(`SELECT id FROM staff_shifts WHERE staff_id = ? AND status = 'open'
        AND starts_at < ? AND ends_at > ? LIMIT 1`, [server.id, shiftEnd, shiftStart]);
      if (overlap) continue;
      await connection.execute(`INSERT INTO staff_shifts (staff_id, starts_at, ends_at, status, created_by)
        VALUES (?, ?, ?, 'open', ?)`, [server.id, shiftStart, shiftEnd, adminId]);
    }
    return server;
  }
  return null;
}
const diningRequest = `SELECT b.area_id AS areaId, b.party_size AS partySize,
  DATE_FORMAT(b.preferred_at, '%Y-%m-%d %H:%i:%s') AS preferredAt,
  b.preferred_at > NOW() AS isFuture, b.status
  FROM dining_bookings b WHERE b.id = ?`;

router.get("/dining/:id/options", async (req, res) => {
  const id = bookingId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid booking ID." });
  try {
    const [[booking]] = await db.execute(diningRequest, [id]);
    if (!booking) return res.status(404).json({ message: "Dining request not found." });
    if (booking.status !== "requested" || !booking.isFuture || !validDiningStart(booking.preferredAt)) {
      return res.status(409).json({ message: "Only upcoming pending dining requests can be confirmed." });
    }
    const [tables] = await db.execute(
      `SELECT t.id, t.table_code AS code, t.seats FROM dining_tables t
       WHERE t.area_id = ? AND t.status = 'available' AND t.seats >= ?
         AND NOT EXISTS (SELECT 1 FROM dining_bookings confirmed
           WHERE confirmed.table_id = t.id AND confirmed.status = 'confirmed'
             AND confirmed.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
             AND DATE_ADD(confirmed.preferred_at, INTERVAL ? MINUTE) > ?)
       ORDER BY t.seats, t.table_code`,
      [booking.areaId, booking.partySize, booking.preferredAt, diningDurationMinutes,
        diningDurationMinutes, booking.preferredAt]
    );
    res.json({ tables, durationMinutes: diningDurationMinutes, arrivalGraceMinutes: diningArrivalGraceMinutes });
  } catch (error) {
    console.error("Dining confirmation options error:", error.message);
    res.status(500).json({ message: "Table options unavailable." });
  }
});

router.post("/dining/:id/confirm", async (req, res) => {
  const id = bookingId(req.params.id);
  const tableId = bookingId(req.body?.tableId);
  if (!id || !tableId) return res.status(400).json({ message: "Choose a valid request and table." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[booking]] = await connection.execute(`${diningRequest} FOR UPDATE`, [id]);
    if (!booking) return res.status(404).json({ message: "Dining request not found." });
    if (booking.status !== "requested" || !booking.isFuture || !validDiningStart(booking.preferredAt)) {
      return res.status(409).json({ message: "This dining request is no longer pending or upcoming." });
    }
    const [[table]] = await connection.execute(
      "SELECT area_id AS areaId, seats, status FROM dining_tables WHERE id = ? FOR UPDATE", [tableId]
    );
    if (!table || table.areaId !== booking.areaId || table.status !== "available" || table.seats < booking.partySize) {
      return res.status(409).json({ message: "This table is unavailable or does not fit the dining request." });
    }
    const [[overlap]] = await connection.execute(
      `SELECT id FROM dining_bookings WHERE table_id = ? AND status = 'confirmed'
         AND preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
         AND DATE_ADD(preferred_at, INTERVAL ? MINUTE) > ? LIMIT 1`,
      [tableId, booking.preferredAt, diningDurationMinutes,
        diningDurationMinutes, booking.preferredAt]
    );
    if (overlap) return res.status(409).json({ message: "This table is already reserved during that two-hour period." });
    const server = await assignDiningServer(connection, booking.preferredAt, req.admin.id);
    if (!server) return res.status(409).json({ message: "No restaurant employee is available for this dining time. Schedule a restaurant shift or add staff before confirming." });
    const stockError = await deductBookingInventory(connection, "dining", id, req.admin.id, 1);
    if (stockError) return res.status(409).json({ message: stockError });
    await connection.execute("UPDATE dining_bookings SET table_id = ?, assigned_server_id = ?, status = 'confirmed' WHERE id = ?", [tableId, server.id, id]);
    await connection.execute(
      "INSERT INTO booking_status_events (dining_booking_id, old_status, new_status, actor_id, reason) VALUES (?, 'requested', 'confirmed', ?, ?)",
      [id, req.admin.id, `Table #${tableId}; restaurant server ${server.name} (#${server.id}).`]
    );
    await notifyBooking(connection, "dining", id, "confirmed");
    await connection.commit();
    committed = true;
    res.json({ type: "dining", id, status: "confirmed", tableId, serverId: server.id, serverName: server.name });
  } catch (error) {
    console.error("Confirm Dining request error:", error.message);
    res.status(500).json({ message: "Could not confirm Dining request." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
